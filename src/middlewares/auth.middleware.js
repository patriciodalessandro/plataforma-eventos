import passport from "../config/passport.config.js";

export const authenticate = (strategy) => (req, res, next) => {
    passport.authenticate(strategy, { session: false }, (err, user, info) => {
        if (err) {
            return res.status(500).json({ status: "error", message: "Error interno del servidor" });
        }
        if (!user) {
            if (strategy === "current") {
                return res.status(401).json({ status: "error", message: "No autenticado" });
            }
            return res.status(info.status).json({ status: "error", message: info.message });
        }
        req.user = user;
        next();
    })(req, res, next);
};
