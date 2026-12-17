import { signToken } from "../utils/jwt.js";
import { config } from "../config/config.js";

const cookieOptions = {
    httpOnly: true,
    sameSite: "lax",
    secure: config.NODE_ENV === "production",
    path: "/"
};

export const getSessions = (req, res) => {
    res.json({ status: "success", message: "Módulo de sesiones activo" });
};

export const register = (req, res) => {
    res.status(201).json({ status: "success", payload: req.user });
};

export const login = (req, res) => {
    try {
        const token = signToken(req.user);
        res.cookie("currentUser", token, { ...cookieOptions, maxAge: 3600000 });
        res.json({ status: "success", message: "Login correcto" });
    } catch {
        res.status(500).json({ status: "error", message: "Error interno del servidor" });
    }
};

export const current = (req, res) => {
    res.set("Cache-Control", "no-store");
    res.json({ status: "success", payload: req.user });
};

export const logout = (req, res) => {
    res.clearCookie("currentUser", cookieOptions);
    res.json({ status: "success", message: "Sesión cerrada" });
};
