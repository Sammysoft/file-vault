import { useEffect, useState } from "react";

// Minimal hash router. Routes:
//   #/                  -> root file browser
//   #/folder/:id        -> a folder
//   #/share/:token      -> public share view
//   #/login, #/register -> auth pages

export function useHashRoute() {
  const [hash, setHash] = useState(() => window.location.hash || "#/");
  useEffect(() => {
    const onChange = () => setHash(window.location.hash || "#/");
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return hash;
}

export function navigate(path: string) {
  window.location.hash = path;
}

export function parseRoute(hash: string) {
  const clean = hash.replace(/^#/, "");
  const parts = clean.split("/").filter(Boolean);
  if (parts[0] === "folder" && parts[1])
    return { name: "folder" as const, folderId: decodeURIComponent(parts[1]) };
  if (parts[0] === "share" && parts[1])
    return { name: "share" as const, token: decodeURIComponent(parts[1]) };
  if (parts[0] === "login") return { name: "login" as const };
  if (parts[0] === "register") return { name: "register" as const };
  return { name: "root" as const };
}
