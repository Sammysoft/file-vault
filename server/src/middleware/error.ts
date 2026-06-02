import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { ApiError } from "../lib/errors.js";

// Async route wrapper so thrown errors hit the error handler.
export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) =>
    Promise.resolve(fn(req, res, next)).catch(next);

// Centralized, consistent error responses. Storage/DB failures degrade to 500
// without crashing the process.
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ error: err.code, message: err.message });
  }
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: "validation",
      message: err.errors.map((e) => e.message).join(", "),
    });
  }
  console.error("Unhandled error:", err);
  return res.status(500).json({ error: "internal", message: "Something went wrong" });
}
