import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import User from "../src/models/User.js";

process.env.JWT_SECRET = randomBytes(32).toString("hex");
process.env.JWT_EXPIRES_IN = "1h";
process.env.NODE_ENV = process.env.NODE_ENV === "production" ? "production" : "test";
const { default: app } = await import("../src/app.js");

test("Sesiones HTTP con MongoDB local", async t => {
    const dbName = "test_" + randomUUID();
    const port = process.env.TEST_MONGO_PORT;
    let mongo;
    let uri;
    if (port) {
        if (!/^\d{1,5}$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
            throw new Error("TEST_MONGO_PORT debe ser un puerto entre 1 y 65535");
        }
        uri = `mongodb://127.0.0.1:${port}/${dbName}`;
    } else {
        mongo = await MongoMemoryServer.create({
            binary: { version: "7.0.14" },
            instance: { args: process.platform === "win32" ? [] : ["--nounixsocket", "--wiredTigerCacheSizeGB", "0.3"] }
        });
        uri = mongo.getUri(dbName);
    }
    t.after(async () => {
        try {
            if (mongoose.connection.readyState === 1 && mongoose.connection.name === dbName) {
                await mongoose.connection.dropDatabase();
            }
        } finally {
            try {
                await mongoose.disconnect();
            } finally {
                await mongo?.stop();
            }
        }
    });
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 });
    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(() => server.close());
    const base = "http://127.0.0.1:" + server.address().port + "/api/";
    const request = async (path, code, data, cookie = "") => {
        const res = await fetch(base + path, {
            method: data ? "POST" : "GET",
            headers: { "Content-Type": "application/json", cookie },
            body: JSON.stringify(data)
        });
        assert.equal(res.status, code, path);
        const body = await res.json();
        assert.ok(!JSON.stringify(body).includes("password"));
        return { ...body, cookie: res.headers.get("set-cookie") };
    };

    const credentials = { email: "ana@example.com", password: "Secreta123" };
    const user = { ...credentials, email: " ANA@example.com ", first_name: "Ana", last_name: "Perez" };
    await t.test("Eventos y servidor disponibles", async () => {
        await request("health", 200);
        await request("events", 200);
    });
    await t.test("Registro, validación, normalización, hash y duplicados", async () => {
        await request("sessions/register", 400, {});
        await request("sessions/register", 400, { ...user, email: "ana" });
        const result = await request("sessions/register", 201, { ...user, role: "admin" });
        assert.equal(result.payload.email, credentials.email);
        assert.equal(result.payload.role, "user");
        const stored = await User.findById(result.payload.id).select("+password");
        assert.match(stored.password, /^\$2[ab]\$/);
        await request("sessions/register", 409, { ...user, ...credentials });
    });
    await t.test("El registro ignora el rol organizer y rechaza contraseñas cortas", async () => {
        const other = { ...user, email: "otra@example.com", role: "organizer" };
        await request("sessions/register", 400, { ...other, password: "corta" });
        const result = await request("sessions/register", 201, other);
        assert.equal(result.payload.role, "user");
        assert.equal(result.cookie, null);
    });
    await t.test("Campos vacíos y cookie malformada", async () => {
        await request("sessions/register", 400, { ...user, first_name: "  " });
        await request("sessions/login", 400, { ...credentials, password: "   " });
        await request("sessions/login", 400, { ...credentials, email: "" });
        await request("sessions/current", 401, undefined, "currentUser=malformada");
    });
    await t.test("Credenciales incorrectas y campos ausentes", async () => {
        await request("sessions/login", 400, {});
        for (const change of [{ email: "otro@example.com" }, { password: "incorrecta" }]) {
            const result = await request("sessions/login", 401, { ...credentials, ...change });
            assert.equal(result.message, "Credenciales inválidas");
            assert.equal(result.cookie, null);
        }
    });
    await t.test("Login, cookie, current, logout y acceso sin sesión", async () => {
        const { cookie, message } = await request("sessions/login", 200, credentials);
        assert.equal(message, "Login correcto");
        assert.match(cookie, /^currentUser=/);
        for (const flag of ["HttpOnly", "SameSite=Lax", "Max-Age=3600"]) assert.ok(cookie.includes(flag));
        assert.equal(cookie.includes("Secure"), process.env.NODE_ENV === "production");
        const pair = cookie.split(";")[0];
        const { payload } = await request("sessions/current", 200, undefined, pair);
        const { iat, exp, ...claims } = jwt.verify(pair.split("=")[1], process.env.JWT_SECRET);
        assert.equal(exp - iat, 3600);
        assert.deepEqual(claims, payload);
        assert.deepEqual(payload, { id: String((await User.findOne({ email: credentials.email }))._id), email: credentials.email, role: "user" });
        const logout = await request("sessions/logout", 200, {}, pair);
        assert.match(logout.cookie, /^currentUser=;.*Expires=.*1970/);
        assert.equal(logout.message, "Sesión cerrada");
        const missing = await request("sessions/current", 401);
        assert.equal(missing.message, "No autenticado");
    });
    await t.test("Token alterado o vencido", async () => {
        const claims = { id: "test", email: credentials.email, role: "user" };
        const expired = jwt.sign(claims, process.env.JWT_SECRET, { expiresIn: -1 });
        const valid = jwt.sign(claims, process.env.JWT_SECRET, { expiresIn: "1h" });
        for (const token of [expired, valid + "a"]) {
            const result = await request("sessions/current", 401, undefined, "currentUser=" + token);
            assert.equal(result.message, "No autenticado");
        }
    });
});
