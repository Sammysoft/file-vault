import styled, { keyframes } from "styled-components";
import type { UploadTask } from "../hooks/useUploads";
import { IconButton } from "./ui";
import { formatSize, fileEmoji } from "../utils/format";

const slideUp = keyframes`from { opacity: 0; transform: translateY(16px) } to { opacity: 1; transform: translateY(0) }`;

const Panel = styled.div`
  position: fixed; bottom: 24px; left: 24px; width: 340px; z-index: 800;
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radius.lg};
  box-shadow: ${({ theme }) => theme.shadow.lg};
  overflow: hidden; animation: ${slideUp} 0.2s ease;
`;
const Header = styled.div`
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px 14px; border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  font-weight: 600; font-size: 13px;
`;
const List = styled.div`max-height: 280px; overflow-y: auto;`;
const Row = styled.div`
  display: flex; align-items: center; gap: 10px; padding: 10px 14px;
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  &:last-child { border-bottom: none; }
`;
const Meta = styled.div`flex: 1; min-width: 0;`;
const Name = styled.div`
  font-size: 12.5px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
`;
const Bar = styled.div`
  height: 4px; border-radius: 999px; background: ${({ theme }) => theme.colors.border}; margin-top: 6px; overflow: hidden;
`;
const Fill = styled.div<{ $pct: number; $tone: string }>`
  height: 100%; width: ${({ $pct }) => $pct}%; background: ${({ $tone }) => $tone}; transition: width 0.15s ease;
`;
const Status = styled.div<{ $tone?: string }>`
  font-size: 11px; margin-top: 3px; color: ${({ $tone, theme }) => $tone ?? theme.colors.textMuted};
`;

export function UploadQueue({
  tasks,
  onClear,
  onDismiss,
}: {
  tasks: UploadTask[];
  onClear: () => void;
  onDismiss: (id: string) => void;
}) {
  if (tasks.length === 0) return null;
  const active = tasks.filter((t) => t.status !== "done" && t.status !== "error").length;

  const toneFor = (t: UploadTask) =>
    t.status === "error" ? "#ef4444" : t.status === "done" ? "#22c55e" : "#6366f1";

  const label = (t: UploadTask) => {
    switch (t.status) {
      case "validating": return "Preparing…";
      case "uploading": return `Uploading · ${t.progress}%`;
      case "finalizing": return "Finalizing…";
      case "done": return "Completed";
      case "error": return t.error ?? "Failed";
    }
  };

  return (
    <Panel>
      <Header>
        <span>{active > 0 ? `Uploading ${active} file${active > 1 ? "s" : ""}…` : "Uploads"}</span>
        <IconButton title="Clear completed" onClick={onClear} style={{ width: 26, height: 26 }}>×</IconButton>
      </Header>
      <List>
        {tasks.map((t) => (
          <Row key={t.id}>
            <span style={{ fontSize: 18 }}>{fileEmoji("", t.name)}</span>
            <Meta>
              <Name title={t.name}>{t.name}</Name>
              <Bar><Fill $pct={t.status === "error" ? 100 : t.progress} $tone={toneFor(t)} /></Bar>
              <Status $tone={t.status === "error" ? "#fca5a5" : t.status === "done" ? "#86efac" : undefined}>
                {formatSize(t.size)} · {label(t)}
              </Status>
            </Meta>
            {(t.status === "error" || t.status === "done") && (
              <IconButton onClick={() => onDismiss(t.id)} style={{ width: 26, height: 26 }}>×</IconButton>
            )}
          </Row>
        ))}
      </List>
    </Panel>
  );
}
