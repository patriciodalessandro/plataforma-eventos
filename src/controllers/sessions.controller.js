import { registerUser, loginUser } from "../services/sessions.service.js";
import { config } from "../config/config.js";

const cookieOptions = {
    httpOnly: true,
    sameSite: "lax",
    secure: config.NODE_ENV === "production",
    path: "/"
};

const handleError = (res, error) => {
    if (error.code === 11000) {
        return res.status(409).json({ status: "error", message: "El email ya está registrado" });
    }
    res.status(error.status || 500).json({
        status: "error",
        message: error.status ? error.message : "Error interno del servidor"
    });
};

export const getSessions = (req, res) => {
    res.json({ status: "success", message: "Módulo de sesiones activo" });
};

export const register = async (req, res) => {
    try {
        const user = await registerUser(req.body);
        res.status(201).json({ status: "success", payload: user });
    } catch (error) {
        handleError(res, error);
    }
};

export const login = async (req, res) => {
    try {
        const token = await loginUser(req.body);
        res.cookie("currentUser", token, { ...cookieOptions, maxAge: 3600000 });
        res.json({ status: "success", message: "Login correcto" });
    } catch (error) {
        handleError(res, error);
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
