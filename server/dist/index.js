import express from "express";
import cors from "cors";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "./config.js";
import { requireAuth } from "./middleware/auth.js";
import { errorHandler } from "./middleware/error.js";
import { authRouter } from "./routes/auth.js";
import { foldersRouter } from "./routes/folders.js";
import { uploadsRouter } from "./routes/uploads.js";
import { filesRouter } from "./routes/files.js";
import { shareRouter } from "./routes/share.js";
import { searchRouter } from "./routes/search.js";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
app.use(cors({ origin: config.corsOrigin, credentials: true }));
app.use(express.json());
// ---- API routes ----
app.get("/api/health", (_req, res) => res.json({ ok: true }));
// Public
app.use("/api/auth", authRouter);
app.use("/api/share", shareRouter);
// Authenticated
app.use("/api/folders", requireAuth, foldersRouter);
app.use("/api/uploads", requireAuth, uploadsRouter);
app.use("/api/files", requireAuth, filesRouter);
app.use("/api/search", requireAuth, searchRouter);
app.use(errorHandler);
// ---- Serve the React frontend build ----
// The Vite build lands in ../dist/.  The server serves index.html as a
// catch-all SPA fallback so client-side routing (/#/…) works.
const dist = path.resolve(__dirname, "../../dist");
app.use(express.static(dist));
// SPA fallback — serve index.html for any route that isn't an API call
app.get(/^(?!\/api\/).*$/, (_req, res) => {
    res.sendFile(path.join(dist, "index.html"));
});
// Last-resort guards so storage/DB failures never crash the process
process.on("unhandledRejection", (r) => console.error("unhandledRejection:", r));
process.on("uncaughtException", (e) => console.error("uncaughtException:", e));
app.listen(config.port, () => {
    console.log(`FileVault server running on http://localhost:${config.port}`);
    console.log(`  API  : http://localhost:${config.port}/api`);
    console.log(`  Frontend: http://localhost:${config.port}`);
});
