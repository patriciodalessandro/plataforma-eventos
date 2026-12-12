import { verifyToken } from "../utils/jwt.js";

export const auth = (req, res, next) => {
    try {
        const { id, email, role } = verifyToken(req.cookies.currentUser);
        req.user = { id, email, role };
    } catch {
        return res.status(401).json({ status: "error", message: "No autenticado" });
    }
    next();
};
