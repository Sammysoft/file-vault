import jwt from "jsonwebtoken";
import { config } from "../config.js";
export function signJwt(payload) {
    const secret = config.jwtSecret;
    const options = { expiresIn: config.jwtExpiresIn };
    return jwt.sign(payload, secret, options);
}
export function verifyJwt(token) {
    return jwt.verify(token, config.jwtSecret);
}
