import jwt from "jsonwebtoken";
import { config } from "../config/config.js";

export const signToken = ({ id, email, role }) =>
    jwt.sign({ id, email, role }, config.JWT_SECRET, {
        algorithm: "HS256",
        expiresIn: config.JWT_EXPIRES_IN
    });
