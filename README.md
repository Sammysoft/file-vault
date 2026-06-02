# 🗄️ FileVault — Fullstack File Management App

Upload files directly to S3, organize them into nested folders, preview them,
and share via short-lived signed links that work with no login.

- **Frontend:** React + TypeScript + **styled-components** (Vite)
- **Backend:** Node.js + **Express** + TypeScript + Prisma (Postgres) + AWS SDK v3
- **Storage:** S3-compatible (MinIO locally, or AWS S3)

---

## ⚡️ Quick start (both frontend + backend, under 5 min)

### 1) Infra (Postgres + MinIO)
```bash
docker compose up -d
# Creates Postgres on :5432, MinIO S3 on :9000 with a `filevault` bucket
```

### OR

### Run postgres in docker

```bash
docker run --name postgres-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=filevault -p 5432:5432 -d postgres:14
#Create Postgres database and runs it
```

### 2) Backend
```bash
cd server
cp .env.example .env          # defaults match docker-compose out of the box
npm install
npm run prisma:generate
npx prisma migrate dev --name init
npm run dev                   # http://localhost:4000
```

### 3) Frontend (dev)
```bash
# in the project root
npm install
npm run dev                   # http://localhost:5173 — proxies /api → :4000
```

### Production (single server)
```bash
# Build frontend
npm run build                 # produces dist/index.html

# Server now serves both the API and the SPA
cd server
npm run build
npm start                     # http://localhost:4000 (serves API + frontend)
```

---

## 🧱 Architecture

### Request flow
```
Browser ──fetch──▶ Express /api/auth/login     → JWT
Browser ──fetch──▶ Express /api/folders        → Prisma → Postgres
Browser ──fetch──▶ Express /api/uploads/init   → presigned S3 URL
Browser ──XHR──▶  MinIO/S3 PUT (bytes direct)  → storage
Browser ──fetch──▶ Express /api/uploads/:id/complete → HEAD storage → READY
Browser ──fetch──▶ Express /api/share/:token   → presigned GET (no auth)
```

### Key design decisions

**Files never touch the server.** The browser uploads bytes directly to S3/MinIO
via a presigned PUT URL returned by `/uploads/init`. The presigned URL bakes in
Content-Type and Content-Length, so the client can't upload a different or
larger object than it declared.

**Race-free upload flow.** The DB row is created at `init` time (in `PENDING`
state) with a stable `storageKey`. `complete` always has a handle to the same
row, so there is no race. Re-calling `complete` is idempotent.

**Recursive soft deletes.** Deleting a folder stamps a single `deletedAt` on
the folder, every descendant folder, and every contained file inside a DB
transaction. All read queries filter `deletedAt IS NULL`, so deleted items
can never leak into any listing, search, or share result.

**Share expiry at query level.** `WHERE expiresAt > now()` in the SQL — expired
tokens simply don't match. No application-level checks needed.

**Ownership enforcement.** Every authenticated query is scoped by `ownerId`.
Even if you know another user's resource ID, it 404s.

### Frontend ↔ Backend communication

In **development** Vite proxies `/api/*` to the Express server at `:4000`, so
the frontend makes relative fetch calls and CORS isn't needed.

In **production** the same Express process serves the SPA from `dist/` AND
handles the API, so everything runs on one port.

The API client lives in `src/api/client.ts` — all network/transport logic is
isolated in one module. The frontend UI calls typed functions like
`login()`, `listRoot()`, `upload()`, etc.

The upload function implements the full presigned flow:
```ts
async function upload(file, folderId, { onProgress }) {
  const { uploadUrl } = await fetch("/api/uploads/init");   // presigned PUT
  await xhr.put(uploadUrl, file, onProgress);               // browser → S3
  return await fetch("/api/uploads/:id/complete");           // verify + READY
}
```

### Frontend structure
```
src/
  api/client.ts       — fetch calls + XHR presigned upload (real HTTP)
  api/types.ts        — shared TS types
  context/            — Auth, Toast providers
  hooks/useUploads.ts — upload queue lifecycle (per-file progress)
  components/         — EntryView, Breadcrumbs, UploadQueue, PreviewModal, ConfirmDialog
  pages/              — AuthPage, FileBrowser, SharePage
  router.ts           — hash router (back button + incognito share links)
```

---

## 🔌 Environment variables (server)
See `server/.env.example`. Key vars: `JWT_SECRET`, `DATABASE_URL`,
`S3_*` (endpoint/bucket/keys), `SHARE_TOKEN_TTL_SECONDS`, `MAX_UPLOAD_BYTES`.

The frontend uses `VITE_API_URL` (optional) — defaults to empty string (same
origin). In dev the Vite proxy handles forwarding to `:4000`.

---

## ✅ Stretch goals included
- **File-type restriction** — images + PDFs only, enforced client-side *and*
  server-side (presigned Content-Type constraint + init validation).
- **Folder size rollup** — `GET /api/folders/:id` returns recursive `totalSize`.
- **Search** — `GET /api/search?q=` over the user's filenames.

---

## 🔁 What I'd do differently with more time
- TanStack Query for server-state caching + optimistic mutations.
- Real-time upload progress across folder navigation (global provider).
- Refresh-token rotation; currently a single long-lived access token.
- Pagination/virtualization for large folders.
- Background worker for quarantine + thumbnail generation.
- Integration tests around the init→complete race and recursive delete.
