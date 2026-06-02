export function formatSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const val = bytes / Math.pow(1024, i);
  return `${val.toFixed(val >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay)
    return `Today, ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  return d.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
}

export function fileEmoji(contentType: string, name: string): string {
  if (contentType.startsWith("image/")) return "🖼️";
  if (contentType === "application/pdf" || name.toLowerCase().endsWith(".pdf")) return "📕";
  if (contentType.startsWith("video/")) return "🎬";
  if (contentType.startsWith("audio/")) return "🎵";
  if (/\.(zip|rar|7z|tar|gz)$/i.test(name)) return "🗜️";
  if (/\.(doc|docx)$/i.test(name)) return "📘";
  if (/\.(xls|xlsx|csv)$/i.test(name)) return "📊";
  return "📄";
}
