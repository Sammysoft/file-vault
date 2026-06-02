import { Router } from "express";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { config } from "../config.js";
import { ApiError } from "../lib/errors.js";
import { asyncHandler } from "../middleware/error.js";
import { objectExists, presignUpload } from "../lib/s3.js";
export const uploadsRouter = Router();
// Check if any share token for a given file is still valid
async function hasActiveShare(fileId) {
    const count = await prisma.share.count({
        where: { fileId, expiresAt: { gt: new Date() } },
    });
    return count > 0;
}
// POST /uploads/init
uploadsRouter.post("/init", asyncHandler(async (req, res) => {
    const body = z
        .object({
        filename: z.string().min(1),
        size: z.number().int().positive(),
        contentType: z.string().min(1),
        folderId: z.string().nullish(),
    })
        .parse(req.body);
    if (body.size > config.maxUploadBytes)
        throw ApiError.tooLarge("File exceeds the 10MB limit");
    if (!config.allowedContentTypes.some((t) => body.contentType.startsWith(t)))
        throw ApiError.unsupported("Only images and PDFs are allowed");
    if (body.folderId) {
        const folder = await prisma.folder.findFirst({
            where: { id: body.folderId, ownerId: req.userId, deletedAt: null },
        });
        if (!folder)
            throw ApiError.notFound("Target folder not found");
    }
    const storageKey = `${req.userId}/${randomUUID()}`;
    const file = await prisma.file.create({
        data: {
            name: body.filename,
            size: body.size,
            contentType: body.contentType,
            storageKey,
            status: "PENDING",
            ownerId: req.userId,
            folderId: body.folderId ?? null,
        },
    });
    const uploadUrl = await presignUpload(storageKey, body.contentType, body.size);
    res.status(201).json({ uploadId: file.id, fileId: file.id, uploadUrl });
}));
// POST /uploads/:id/complete
uploadsRouter.post("/:id/complete", asyncHandler(async (req, res) => {
    const file = await prisma.file.findFirst({
        where: { id: req.params.id, ownerId: req.userId, deletedAt: null },
    });
    if (!file)
        throw ApiError.notFound("Upload not found");
    if (file.status === "READY") {
        const share = await hasActiveShare(file.id);
        return res.json({
            id: file.id, name: file.name, size: file.size, contentType: file.contentType,
            status: file.status, folderId: file.folderId,
            createdAt: file.createdAt.toISOString(), updatedAt: file.updatedAt.toISOString(),
            hasActiveShare: share,
        });
    }
    const { exists, size } = await objectExists(file.storageKey);
    if (!exists)
        throw ApiError.conflict("Object not found in storage — upload did not complete");
    if (size !== undefined && size > config.maxUploadBytes)
        throw ApiError.tooLarge("Uploaded object exceeds the size limit");
    // (Stretch) simulate a quick quarantine/validation delay
    await new Promise((r) => setTimeout(r, 400));
    const updated = await prisma.file.update({
        where: { id: file.id },
        data: { status: "READY" },
    });
    res.json({
        id: updated.id, name: updated.name, size: updated.size,
        contentType: updated.contentType, status: updated.status,
        folderId: updated.folderId,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
        hasActiveShare: false,
    });
}));
