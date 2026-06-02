// Single error shape used across the API: { error, message }.
export class ApiError extends Error {
    status;
    code;
    constructor(status, code, message) {
        super(message);
        this.status = status;
        this.code = code;
    }
    static badRequest(msg) {
        return new ApiError(400, "validation", msg);
    }
    static unauthorized(msg = "Authentication required") {
        return new ApiError(401, "unauthorized", msg);
    }
    static forbidden(msg = "You don't have access to this resource") {
        return new ApiError(403, "forbidden", msg);
    }
    static notFound(msg = "Resource not found") {
        return new ApiError(404, "not_found", msg);
    }
    static conflict(msg) {
        return new ApiError(409, "conflict", msg);
    }
    static tooLarge(msg = "File too large") {
        return new ApiError(413, "too_large", msg);
    }
    static unsupported(msg = "Unsupported file type") {
        return new ApiError(415, "unsupported_type", msg);
    }
}
