import { useEffect, useState } from "react";
import styled, { keyframes } from "styled-components";
import { getDownloadUrl } from "../api/client";
import type { FileItem } from "../api/types";
import { Button } from "./ui";
import { formatSize, fileEmoji } from "../utils/format";

const fade = keyframes`from { opacity: 0 } to { opacity: 1 }`;
const Overlay = styled.div`
  position: fixed; inset: 0; background: rgba(0,0,0,0.78); z-index: 950;
  display: flex; flex-direction: column; animation: ${fade} 0.15s ease;
`;
const Top = styled.div`
  display: flex; align-items: center; justify-content: space-between; padding: 16px 22px; gap: 16px;
  color: #fff;
`;
const Body = styled.div`
  flex: 1; display: flex; align-items: center; justify-content: center; padding: 0 24px 32px; min-height: 0;
  img { max-width: 90%; max-height: 100%; object-fit: contain; border-radius: 8px; }
  iframe { width: min(900px, 90%); height: 100%; border: 0; border-radius: 8px; background: #fff; }
`;
const Placeholder = styled.div`
  text-align: center; color: #cbd2e0;
  div:first-child { font-size: 80px; }
`;

export function PreviewModal({ file, onClose }: { file: FileItem; onClose: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const [err, setErr] = useState(false);
  const previewable = file.contentType.startsWith("image/") || file.contentType === "application/pdf";

  useEffect(() => {
    let revoke: string | null = null;
    (async () => {
      try {
        const u = await getDownloadUrl(file.id);
        revoke = u;
        setUrl(u);
      } catch {
        setErr(true);
      }
    })();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (revoke) URL.revokeObjectURL(revoke);
    };
  }, [file.id, onClose]);

  const download = () => {
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
  };

  return (
    <Overlay onClick={onClose}>
      <Top onClick={(e) => e.stopPropagation()}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {file.name}
          </div>
          <div style={{ fontSize: 12, color: "#9aa3b5" }}>{formatSize(file.size)}</div>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Button $variant="ghost" onClick={download} disabled={!url} style={{ color: "#fff" }}>⬇ Download</Button>
          <Button $variant="ghost" onClick={onClose} style={{ color: "#fff" }}>Close ✕</Button>
        </div>
      </Top>
      <Body onClick={(e) => e.stopPropagation()}>
        {err && <Placeholder><div>⚠️</div><p>Could not load preview.</p></Placeholder>}
        {!err && url && previewable && file.contentType.startsWith("image/") && (
          <img src={url} alt={file.name} />
        )}
        {!err && url && previewable && file.contentType === "application/pdf" && (
          <iframe src={url} title={file.name} />
        )}
        {!err && url && !previewable && (
          <Placeholder>
            <div>{fileEmoji(file.contentType, file.name)}</div>
            <p>No inline preview for this file type.</p>
            <Button onClick={download}>⬇ Download</Button>
          </Placeholder>
        )}
        {!err && !url && <Placeholder><div>⏳</div><p>Loading…</p></Placeholder>}
      </Body>
    </Overlay>
  );
}
