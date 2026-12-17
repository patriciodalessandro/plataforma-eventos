import passport from "passport";
import { Strategy as CustomStrategy } from "passport-custom";
import { Strategy as JwtStrategy } from "passport-jwt";
import { config } from "./config.js";
import { registerUser, loginUser } from "../services/sessions.service.js";

// Cada estrategia usa solo el cuerpo JSON y conserva las validaciones del servicio.
const bodyStrategy = (authenticate) => new CustomStrategy(async (req, done) => {
    let user;
    try {
        user = await authenticate(req.body);
    } catch (error) {
        if (error.code === 11000) {
            return done(null, false, { status: 409, message: "El email ya está registrado" });
        }
        if ([400, 401, 409].includes(error.status)) {
            return done(null, false, { status: error.status, message: error.message });
        }
        return done(error);
    }
    return done(null, user);
});

passport.use("register", bodyStrategy(registerUser));
passport.use("login", bodyStrategy(loginUser));

passport.use("current", new JwtStrategy({
    jwtFromRequest: req => req.cookies?.currentUser || null,
    secretOrKey: config.JWT_SECRET,
    algorithms: ["HS256"]
}, ({ id, email, role }, done) => {
    if (!id || !email || !role) return done(null, false);
    return done(null, { id, email, role });
}));

export default passport;
