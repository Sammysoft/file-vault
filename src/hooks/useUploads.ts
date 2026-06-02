import { useCallback, useRef, useState } from "react";
import { upload, ApiError, type FileItem, type UploadHandlers } from "../api/client";
import { ALLOWED_TYPES, MAX_FILE_SIZE } from "../api/types";

export interface UploadTask {
  id: string;
  name: string;
  size: number;
  progress: number;
  status: "validating" | "uploading" | "finalizing" | "done" | "error";
  error?: string;
}

function validate(file: File): string | null {
  if (file.size > MAX_FILE_SIZE) return "Exceeds the 10MB limit";
  if (file.size === 0) return "File is empty";
  const type = file.type || "";
  if (!ALLOWED_TYPES.some((t) => type.startsWith(t))) return "Only images and PDFs allowed";
  return null;
}

export function useUploads(onUploaded: (file: FileItem) => void) {
  const [tasks, setTasks] = useState<UploadTask[]>([]);
  const counter = useRef(0);

  const update = (id: string, patch: Partial<UploadTask>) =>
    setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, ...patch } : t)));

  const clearFinished = useCallback(() => {
    setTasks((ts) => ts.filter((t) => t.status !== "done"));
  }, []);

  const dismiss = useCallback((id: string) => {
    setTasks((ts) => ts.filter((t) => t.id !== id));
  }, []);

  const enqueue = useCallback(
    (files: File[], folderId: string | null) => {
      for (const file of files) {
        const id = `up_${counter.current++}_${Date.now()}`;
        const reason = validate(file);
        const base: UploadTask = {
          id,
          name: file.name,
          size: file.size,
          progress: 0,
          status: reason ? "error" : "validating",
          error: reason ?? undefined,
        };
        setTasks((ts) => [...ts, base]);
        if (reason) continue;

        const handlers: UploadHandlers = {
          onProgress: (pct: number) =>
            update(id, { progress: pct, status: pct >= 100 ? "finalizing" : "uploading" }),
        };

        (async () => {
          try {
            update(id, { status: "uploading" });
            const result = await upload(file, folderId, handlers);
            update(id, { status: "done", progress: 100 });
            onUploaded(result);
            setTimeout(() => dismiss(id), 2500);
          } catch (e) {
            const msg = e instanceof ApiError ? e.message : "Upload failed";
            update(id, { status: "error", error: msg });
          }
        })();
      }
    },
    [onUploaded, dismiss]
  );

  return { tasks, enqueue, dismiss, clearFinished };
}
