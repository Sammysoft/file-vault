import { verifyJwt } from "../lib/jwt.js";
import { ApiError } from "../lib/errors.js";
// Requires a valid Bearer JWT and attaches userId to the request.
export function requireAuth(req, _res, next) {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
        return next(ApiError.unauthorized("Missing or malformed Authorization header"));
    }
    try {
        const payload = verifyJwt(header.slice(7));
        req.userId = payload.sub;
        next();
    }
    catch {
        next(ApiError.unauthorized("Session expired or invalid"));
    }
}
