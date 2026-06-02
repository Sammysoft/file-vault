// Real API client — every call goes to the Express backend via fetch.
// Uploads: init → PUT bytes directly to S3/MinIO (XHR w/ progress) → complete.
// The server never touches file bytes.

import type {
  FileItem,
  FolderItem,
  FolderListing,
  InitUploadResponse,
  ShareResponse,
  ShareDownload,
  User,
} from "./types";

export { ALLOWED_TYPES, MAX_FILE_SIZE, type FileItem, type FolderItem, type FolderListing } from "./types";
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string
  ) {
    super(message);
  }
}

const API = ((import.meta as any).env?.VITE_API_URL ?? "");

const TOKEN_KEY = "filevault-token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}
function setToken(t: string | null) {
  if (t) localStorage.setItem(TOKEN_KEY, t);
  else localStorage.removeItem(TOKEN_KEY);
}
export function logout() {
  setToken(null);
}

/* ---- typed fetch wrapper ---- */

const API_PREFIX = "/api";

async function request<T>(
  path: string,
  init?: RequestInit & { json?: Record<string, unknown> }
): Promise<T> {
  const { json, ...rest } = init ?? {};
  const res = await fetch(`${API}${API_PREFIX}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
    },
    body: json !== undefined ? JSON.stringify(json) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(
      res.status,
      data?.error ?? "unknown",
      data?.message ?? `Request failed with status ${res.status}`
    );
  }
  return data as T;
}

/* ---- direct XHR PUT to presigned S3 URL ---- */

export interface UploadHandlers {
  onProgress?: (pct: number) => void;
}

export async function upload(
  file: File,
  folderId: string | null,
  handlers: UploadHandlers = {}
): Promise<FileItem> {
  // 1. init — server creates PENDING row + returns presigned URL
  const init = await request<InitUploadResponse>("/uploads/init", {
    method: "POST",
    json: {
      filename: file.name,
      size: file.size,
      contentType: file.type || "application/octet-stream",
      folderId,
    },
  });

  // 2. PUT bytes directly to storage (browser → S3, never via our server)
  await putToPresignedUrl(init.uploadUrl, file, file.type, handlers.onProgress);

  // 3. complete — server HEAD-objects storage, flips row to READY
  const raw = await request<Record<string, unknown>>(
    `/uploads/${encodeURIComponent(init.uploadId)}/complete`,
    { method: "POST" }
  );
  return mapFile(raw);
}

function putToPresignedUrl(
  url: string,
  blob: Blob,
  contentType: string,
  onProgress?: (pct: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", contentType);

    xhr.upload.addEventListener("progress", (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    });

    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else
        reject(
          new ApiError(
            xhr.status,
            "upload_failed",
            `Storage upload failed (HTTP ${xhr.status})`
          )
        );
    });
    xhr.addEventListener("error", () =>
      reject(new ApiError(0, "upload_failed", "Network error during upload"))
    );
    xhr.addEventListener("abort", () =>
      reject(new ApiError(0, "upload_aborted", "Upload was cancelled"))
    );
    xhr.send(blob);
  });
}

/* ---- mappers ---- */

function mapFile(raw: Record<string, unknown>): FileItem {
  return {
    id: raw.id as string,
    kind: "file",
    name: raw.name as string,
    size: raw.size as number,
    contentType: raw.contentType as string,
    status: raw.status as FileItem["status"],
    folderId: (raw.folderId ?? null) as string | null,
    createdAt: raw.createdAt as string,
    updatedAt: raw.updatedAt as string,
    hasActiveShare: !!raw.hasActiveShare,
  };
}

function mapFolder(raw: Record<string, unknown>): FolderItem {
  return {
    id: raw.id as string,
    kind: "folder",
    name: raw.name as string,
    parentId: (raw.parentId ?? null) as string | null,
    createdAt: raw.createdAt as string,
    updatedAt: raw.updatedAt as string,
  };
}

function mapListing(raw: Record<string, unknown>): FolderListing {
  const folders = (raw.folders as Record<string, unknown>[]) ?? [];
  const files = (raw.files as Record<string, unknown>[]) ?? [];
  return {
    folder: (raw.folder as FolderItem | null) ?? null,
    breadcrumbs: (raw.breadcrumbs as FolderListing["breadcrumbs"]) ?? [],
    folders: folders.map(mapFolder),
    files: files.map(mapFile),
    totalSize: (raw.totalSize as number) ?? 0,
  };
}

/* ---- Auth ---- */

export async function register(email: string, password: string): Promise<User> {
  const res = await request<{ token: string; user: User }>("/auth/register", {
    method: "POST",
    json: { email, password },
  });
  setToken(res.token);
  return res.user;
}

export async function login(email: string, password: string): Promise<User> {
  const res = await request<{ token: string; user: User }>("/auth/login", {
    method: "POST",
    json: { email, password },
  });
  setToken(res.token);
  return res.user;
}

export async function me(): Promise<User> {
  return request<User>("/auth/me");
}

/* ---- Folders ---- */

export async function listRoot(): Promise<FolderListing> {
  const raw = await request<Record<string, unknown>>("/folders");
  return mapListing(raw);
}

export async function getFolder(id: string): Promise<FolderListing> {
  const raw = await request<Record<string, unknown>>(
    `/folders/${encodeURIComponent(id)}`
  );
  return mapListing(raw);
}

export async function createFolder(
  name: string,
  parentId: string | null
): Promise<FolderItem> {
  const raw = await request<Record<string, unknown>>("/folders", {
    method: "POST",
    json: { name, parentId },
  });
  return mapFolder(raw);
}

export async function renameFolder(_id: string, name: string): Promise<void> {
  await request(`/folders/${encodeURIComponent(_id)}`, {
    method: "PATCH",
    json: { name },
  });
}

export async function deleteFolder(id: string): Promise<void> {
  await request(`/folders/${encodeURIComponent(id)}`, { method: "DELETE" });
}

/* ---- Files ---- */

export async function renameFile(id: string, name: string): Promise<void> {
  await request(`/files/${encodeURIComponent(id)}`, {
    method: "PATCH",
    json: { name },
  });
}

export async function deleteFile(id: string): Promise<void> {
  await request(`/files/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function getDownloadUrl(id: string): Promise<string> {
  const res = await request<{ url: string }>(
    `/files/${encodeURIComponent(id)}/download`
  );
  return res.url;
}

/* ---- Sharing ---- */

export async function shareFile(id: string): Promise<ShareResponse> {
  return request<ShareResponse>(
    `/files/${encodeURIComponent(id)}/share`,
    { method: "POST" }
  );
}

export async function getShare(token: string): Promise<ShareDownload> {
  return request<ShareDownload>(`/share/${encodeURIComponent(token)}`);
}

/* ---- Search ---- */

export async function search(q: string): Promise<FileItem[]> {
  const res = await request<{ files: Record<string, unknown>[] }>(
    `/search?q=${encodeURIComponent(q)}`
  );
  return (res.files ?? []).map(mapFile);
}
