import passport from "./config/passport.config.js";
import cookieParser from "cookie-parser";
import express from "express";
import eventsRouter from "./routes/events.routes.js";
import sessionsRouter from "./routes/sessions.routes.js";

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(passport.initialize());
app.use("/api/events", eventsRouter);
app.use("/api/sessions", sessionsRouter);

app.get("/api/health", (req, res) => {
    res.status(200).json({
        status: "ok",
        message: "Servidor activo"
    });
});

export default app;