import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { asyncHandler } from "../middleware/error.js";

async function hasActiveShare(fileId: string): Promise<boolean> {
  const count = await prisma.share.count({
    where: { fileId, expiresAt: { gt: new Date() } },
  });
  return count > 0;
}

export const searchRouter = Router();

searchRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = String(req.query.q ?? "").trim();
    if (!q) return res.json({ files: [] });
    const files = await prisma.file.findMany({
      where: {
        ownerId: req.userId!,
        deletedAt: null,
        status: "READY",
        name: { contains: q, mode: "insensitive" },
      },
      orderBy: { name: "asc" },
      select: {
        id: true, name: true, size: true, contentType: true,
        folderId: true, createdAt: true, updatedAt: true,
      },
    });
    const enriched = await Promise.all(
      files.map(async (f) => ({
        ...f,
        hasActiveShare: await hasActiveShare(f.id),
        createdAt: f.createdAt.toISOString(),
        updatedAt: f.updatedAt.toISOString(),
      }))
    );
    res.json({ files: enriched });
  })
);
