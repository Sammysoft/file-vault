import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { ApiError } from "../lib/errors.js";
import { asyncHandler } from "../middleware/error.js";
import { presignDownload } from "../lib/s3.js";
export const shareRouter = Router();
// GET /share/:token — PUBLIC (no auth).
// Expiry is enforced in the query (expiresAt > now), not in app code.
shareRouter.get("/:token", asyncHandler(async (req, res) => {
    const share = await prisma.share.findFirst({
        where: { token: req.params.token, expiresAt: { gt: new Date() } },
        include: { file: true },
    });
    if (!share || share.file.deletedAt || share.file.status !== "READY") {
        throw ApiError.notFound("This share link is invalid or has expired");
    }
    res.json({
        name: share.file.name,
        size: share.file.size,
        contentType: share.file.contentType,
        downloadUrl: await presignDownload(share.file.storageKey, share.file.name),
    });
}));
