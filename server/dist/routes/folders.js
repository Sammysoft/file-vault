import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { ApiError } from "../lib/errors.js";
import { asyncHandler } from "../middleware/error.js";
import { recursiveSize, softDeleteFolder } from "../services/folders.js";
export const foldersRouter = Router();
// Helper: check if any share token for a file is still valid
async function hasActiveShare(fileId) {
    const count = await prisma.share.count({
        where: { fileId, expiresAt: { gt: new Date() } },
    });
    return count > 0;
}
// Enrich file objects with hasActiveShare
async function enrichFiles(files) {
    return Promise.all(files.map(async (f) => {
        const share = await hasActiveShare(f.id);
        return { ...f, hasActiveShare: share };
    }));
}
// Build breadcrumbs by walking up the parent chain (ownership-scoped).
async function breadcrumbs(ownerId, folderId) {
    const crumbs = [{ id: null, name: "My Files" }];
    const chain = [];
    let current = folderId;
    while (current) {
        const f = await prisma.folder.findFirst({
            where: { id: current, ownerId, deletedAt: null },
            select: { id: true, name: true, parentId: true },
        });
        if (!f)
            break;
        chain.unshift({ id: f.id, name: f.name });
        current = f.parentId;
    }
    return [...crumbs, ...chain];
}
async function listing(ownerId, folderId) {
    const [folders, files] = await Promise.all([
        prisma.folder.findMany({
            where: { ownerId, parentId: folderId, deletedAt: null },
            orderBy: { name: "asc" },
            select: {
                id: true, name: true, parentId: true,
                createdAt: true, updatedAt: true,
            },
        }),
        prisma.file.findMany({
            where: { ownerId, folderId, deletedAt: null, status: "READY" },
            orderBy: { name: "asc" },
            select: {
                id: true, name: true, size: true, contentType: true,
                status: true, folderId: true, createdAt: true, updatedAt: true,
            },
        }),
    ]);
    const enriched = await enrichFiles(files);
    return {
        breadcrumbs: await breadcrumbs(ownerId, folderId),
        folders,
        files: enriched,
        totalSize: await recursiveSize(ownerId, folderId),
    };
}
// GET /folders — root-level contents
foldersRouter.get("/", asyncHandler(async (req, res) => {
    res.json({ folder: null, ...(await listing(req.userId, null)) });
}));
// GET /folders/:id
foldersRouter.get("/:id", asyncHandler(async (req, res) => {
    const folder = await prisma.folder.findFirst({
        where: { id: req.params.id, ownerId: req.userId, deletedAt: null },
        select: { id: true, name: true, parentId: true, createdAt: true, updatedAt: true },
    });
    if (!folder)
        throw ApiError.notFound("Folder not found");
    res.json({ folder, ...(await listing(req.userId, folder.id)) });
}));
// POST /folders
foldersRouter.post("/", asyncHandler(async (req, res) => {
    const { name, parentId } = z
        .object({
        name: z.string().min(1, "Folder name is required"),
        parentId: z.string().nullish(),
    })
        .parse(req.body);
    if (parentId) {
        const parent = await prisma.folder.findFirst({
            where: { id: parentId, ownerId: req.userId, deletedAt: null },
        });
        if (!parent)
            throw ApiError.notFound("Parent folder not found");
    }
    const folder = await prisma.folder.create({
        data: { name: name.trim(), parentId: parentId ?? null, ownerId: req.userId },
        select: { id: true, name: true, parentId: true, createdAt: true, updatedAt: true },
    });
    res.status(201).json(folder);
}));
// PATCH /folders/:id — rename
foldersRouter.patch("/:id", asyncHandler(async (req, res) => {
    const { name } = z.object({ name: z.string().min(1) }).parse(req.body);
    const { count } = await prisma.folder.updateMany({
        where: { id: req.params.id, ownerId: req.userId, deletedAt: null },
        data: { name: name.trim() },
    });
    if (count === 0)
        throw ApiError.notFound("Folder not found");
    res.json({ ok: true });
}));
// DELETE /folders/:id — recursive soft delete
foldersRouter.delete("/:id", asyncHandler(async (req, res) => {
    const folder = await prisma.folder.findFirst({
        where: { id: req.params.id, ownerId: req.userId, deletedAt: null },
    });
    if (!folder)
        throw ApiError.notFound("Folder not found");
    await softDeleteFolder(req.userId, folder.id);
    res.status(204).send();
}));
