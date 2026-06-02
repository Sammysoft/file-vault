import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { signJwt, verifyJwt } from "../lib/jwt.js";
import { ApiError } from "../lib/errors.js";
import { asyncHandler } from "../middleware/error.js";
import { requireAuth } from "../middleware/auth.js";

export const authRouter = Router();

const credentials = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

// POST /auth/register
authRouter.post(
  "/register",
  asyncHandler(async (req, res) => {
    const { email, password } = credentials.parse(req.body);
    const normalized = email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email: normalized } });
    if (existing) throw ApiError.conflict("An account with that email already exists");
    const user = await prisma.user.create({
      data: { email: normalized, passwordHash: await bcrypt.hash(password, 10) },
    });
    const token = signJwt({ sub: user.id, email: user.email });
    res.status(201).json({ token, user: { id: user.id, email: user.email } });
  })
);

// POST /auth/login
authRouter.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { email, password } = credentials.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw ApiError.unauthorized("Incorrect email or password");
    }
    const token = signJwt({ sub: user.id, email: user.email });
    res.json({ token, user: { id: user.id, email: user.email } });
  })
);

// GET /auth/me
authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { id: true, email: true },
    });
    if (!user) throw ApiError.unauthorized("User not found");
    res.json(user);
  })
);
