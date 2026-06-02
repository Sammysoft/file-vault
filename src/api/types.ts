// Shared API contract types — mirrored exactly by the Express backend.

export interface User {
  id: string;
  email: string;
}

export type FileStatus = "PENDING" | "READY";

export interface FileItem {
  id: string;
  kind: "file";
  name: string;
  size: number;
  contentType: string;
  status: FileStatus;
  folderId: string | null;
  createdAt: string;
  updatedAt: string;
  hasActiveShare: boolean;
}

export interface FolderItem {
  id: string;
  kind: "folder";
  name: string;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FolderListing {
  folder: FolderItem | null;
  breadcrumbs: { id: string | null; name: string }[];
  folders: FolderItem[];
  files: FileItem[];
  totalSize: number;
}

export interface InitUploadResponse {
  uploadId: string;
  fileId: string;
  uploadUrl: string;
}

export interface ShareResponse {
  token: string;
  expiresAt: string;
}

export interface ShareDownload {
  name: string;
  size: number;
  contentType: string;
  downloadUrl: string;
}

export interface ApiError {
  error: string;
  message: string;
  status: number;
}

export type Entry = FileItem | FolderItem;

export const MAX_FILE_SIZE = 10 * 1024 * 1024;
export const ALLOWED_TYPES = ["image/", "application/pdf"];
