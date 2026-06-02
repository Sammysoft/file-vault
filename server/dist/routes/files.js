import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { ApiError } from "../lib/errors.js";
import { asyncHandler } from "../middleware/error.js";
import { presignDownload } from "../lib/s3.js";
async function hasActiveShare(fileId) {
    const count = await prisma.share.count({
        where: { fileId, expiresAt: { gt: new Date() } },
    });
    return count > 0;
}
async function fileResponse(id) {
    const file = await prisma.file.findUnique({
        where: { id },
        select: {
            id: true, name: true, size: true, contentType: true,
            status: true, folderId: true, createdAt: true, updatedAt: true,
        },
    });
    if (!file)
        return null;
    return {
        ...file,
        hasActiveShare: await hasActiveShare(id),
        createdAt: file.createdAt.toISOString(),
        updatedAt: file.updatedAt.toISOString(),
    };
}
export const filesRouter = Router();
// PATCH /files/:id — rename
filesRouter.patch("/:id", asyncHandler(async (req, res) => {
    const { name } = z.object({ name: z.string().min(1) }).parse(req.body);
    const updated = await prisma.file.updateMany({
        where: { id: req.params.id, ownerId: req.userId, deletedAt: null, status: "READY" },
        data: { name: name.trim() },
    });
    if (updated.count === 0)
        throw ApiError.notFound("File not found");
    res.json({ ok: true });
}));
// DELETE /files/:id — soft delete (bytes remain in storage)
filesRouter.delete("/:id", asyncHandler(async (req, res) => {
    const updated = await prisma.file.updateMany({
        where: { id: req.params.id, ownerId: req.userId, deletedAt: null },
        data: { deletedAt: new Date() },
    });
    if (updated.count === 0)
        throw ApiError.notFound("File not found");
    res.status(204).send();
}));
// GET /files/:id/download — presigned GET for the owner
filesRouter.get("/:id/download", asyncHandler(async (req, res) => {
    const file = await prisma.file.findFirst({
        where: { id: req.params.id, ownerId: req.userId, deletedAt: null, status: "READY" },
    });
    if (!file)
        throw ApiError.notFound("File not found");
    const url = await presignDownload(file.storageKey, file.name);
    res.json({ url });
}));
// POST /files/:id/share — create (or reuse) a short-lived signed share token
filesRouter.post("/:id/share", asyncHandler(async (req, res) => {
    const file = await prisma.file.findFirst({
        where: { id: req.params.id, ownerId: req.userId, deletedAt: null, status: "READY" },
    });
    if (!file)
        throw ApiError.notFound("File not found");
    const now = new Date();
    let share = await prisma.share.findFirst({
        where: { fileId: file.id, expiresAt: { gt: now } },
    });
    if (!share) {
        const token = crypto.randomUUID().replace(/-/g, "") + Math.random().toString(36).slice(2, 8);
        share = await prisma.share.create({
            data: {
                token,
                fileId: file.id,
                ownerId: req.userId,
                expiresAt: new Date(now.getTime() + (process.env.SHARE_TOKEN_TTL_SECONDS
                    ? Number(process.env.SHARE_TOKEN_TTL_SECONDS) * 1000
                    : 3600 * 1000)),
            },
        });
    }
    res.status(201).json({ token: share.token, expiresAt: share.expiresAt.toISOString() });
}));
