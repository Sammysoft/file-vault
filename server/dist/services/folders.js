import { prisma } from "../lib/prisma.js";
// Recursively soft-delete a folder, all descendant folders, and their files,
// stamping a single timestamp. Done in a transaction so a partial failure
// doesn't leave the tree half-deleted.
export async function softDeleteFolder(ownerId, rootId) {
    const now = new Date();
    const folderIds = [];
    const queue = [rootId];
    while (queue.length) {
        const id = queue.shift();
        folderIds.push(id);
        const children = await prisma.folder.findMany({
            where: { ownerId, parentId: id, deletedAt: null },
            select: { id: true },
        });
        queue.push(...children.map((c) => c.id));
    }
    await prisma.$transaction([
        prisma.file.updateMany({
            where: { ownerId, folderId: { in: folderIds }, deletedAt: null },
            data: { deletedAt: now },
        }),
        prisma.folder.updateMany({
            where: { ownerId, id: { in: folderIds }, deletedAt: null },
            data: { deletedAt: now },
        }),
    ]);
}
// Recursive total size of all READY, non-deleted files within a folder subtree.
export async function recursiveSize(ownerId, folderId) {
    const folderIds = [];
    const queue = folderId ? [folderId] : [];
    if (folderId) {
        folderIds.push(folderId);
    }
    while (queue.length) {
        const id = queue.shift();
        const children = await prisma.folder.findMany({
            where: { ownerId, parentId: id, deletedAt: null },
            select: { id: true },
        });
        for (const c of children) {
            folderIds.push(c.id);
            queue.push(c.id);
        }
    }
    const agg = await prisma.file.aggregate({
        where: { ownerId, folderId: { in: folderIds }, deletedAt: null, status: "READY" },
        _sum: { size: true },
    });
    return agg._sum.size ?? 0;
}
