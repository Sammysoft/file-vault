import { useEffect, useRef, useState } from "react";
import styled, { css } from "styled-components";
import type { Entry } from "../api/types";
import { Badge, IconButton } from "./ui";
import { formatSize, formatDate, fileEmoji } from "../utils/format";

export interface EntryActions {
  onOpen: (entry: Entry) => void;
  onRename: (entry: Entry, name: string) => void;
  onDelete: (entry: Entry) => void;
  onShare: (entry: Entry) => void;
}

const gridCard = css`
  display: flex; flex-direction: column; gap: 10px; padding: 16px;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.colors.surface};
  position: relative; cursor: pointer; transition: all 0.15s ease;
  &:hover { border-color: ${({ theme }) => theme.colors.borderStrong}; background: ${({ theme }) => theme.colors.surfaceAlt}; }
`;
const listRow = css`
  display: grid; grid-template-columns: 1fr 110px 180px 40px; align-items: center; gap: 12px;
  padding: 10px 14px; border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  cursor: pointer; transition: background 0.12s ease; position: relative;
  &:hover { background: ${({ theme }) => theme.colors.surfaceAlt}; }
`;
const Container = styled.div<{ $list: boolean }>`
  ${({ $list }) => ($list ? listRow : gridCard)}
`;

const Icon = styled.div<{ $list: boolean }>`
  font-size: ${({ $list }) => ($list ? "20px" : "34px")};
  ${({ $list }) => (!$list ? "align-self:flex-start;" : "")}
`;
const Name = styled.div`
  font-weight: 500; font-size: 13.5px; word-break: break-word;
  display: flex; align-items: center; gap: 8px; min-width: 0;
  span.txt { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
`;
const Sub = styled.div`color: ${({ theme }) => theme.colors.textMuted}; font-size: 12px;`;
const RenameInput = styled.input`
  width: 100%; background: ${({ theme }) => theme.colors.bg};
  border: 1px solid ${({ theme }) => theme.colors.primary}; border-radius: 6px;
  padding: 4px 8px; color: ${({ theme }) => theme.colors.text}; font-size: 13.5px; outline: none;
`;

const Menu = styled.div`
  position: absolute; right: 10px; top: 100%; margin-top: 2px; z-index: 20;
  background: ${({ theme }) => theme.colors.surfaceAlt};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radius.md}; box-shadow: ${({ theme }) => theme.shadow.md};
  min-width: 150px; overflow: hidden; padding: 4px;
`;
const MenuItem = styled.button<{ $danger?: boolean }>`
  display: flex; align-items: center; gap: 9px; width: 100%; text-align: left;
  background: none; border: none; padding: 8px 10px; border-radius: 6px; font-size: 13px;
  color: ${({ $danger, theme }) => ($danger ? theme.colors.danger : theme.colors.text)};
  &:hover { background: ${({ theme }) => theme.colors.border}; }
`;
const TopRow = styled.div`display: flex; justify-content: space-between; align-items: flex-start;`;

export function EntryView({
  entry,
  list,
  actions,
}: {
  entry: Entry;
  list: boolean;
  actions: EntryActions;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(entry.name);
  const [menuOpen, setMenuOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [menuOpen]);

  const startEdit = () => {
    setDraft(entry.name);
    setEditing(true);
  };
  const commit = () => {
    setEditing(false);
    const trimmed = draft.trim();
    if (trimmed && trimmed !== entry.name) actions.onRename(entry, trimmed);
  };

  const isFolder = entry.kind === "folder";
  const icon = isFolder ? "📁" : fileEmoji(entry.contentType, entry.name);

  const nameBlock = editing ? (
    <RenameInput
      autoFocus
      value={draft}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit();
        if (e.key === "Escape") setEditing(false);
      }}
    />
  ) : (
    <Name title={entry.name}>
      <span className="txt">{entry.name}</span>
      {!isFolder && entry.hasActiveShare && <Badge $tone="success">🔗 Shared</Badge>}
    </Name>
  );

  const menu = menuOpen && (
    <Menu onClick={(e) => e.stopPropagation()}>
      <MenuItem onClick={() => { setMenuOpen(false); startEdit(); }}>✏️ Rename</MenuItem>
      {!isFolder && (
        <MenuItem onClick={() => { setMenuOpen(false); actions.onShare(entry); }}>🔗 Share link</MenuItem>
      )}
      {!isFolder && (
        <MenuItem onClick={() => { setMenuOpen(false); actions.onOpen(entry); }}>👁 Open</MenuItem>
      )}
      <MenuItem $danger onClick={() => { setMenuOpen(false); actions.onDelete(entry); }}>🗑 Delete</MenuItem>
    </Menu>
  );

  const handleOpen = () => {
    if (editing) return;
    actions.onOpen(entry);
  };

  if (list) {
    return (
      <Container ref={ref} $list onClick={handleOpen} onDoubleClick={(e) => { e.stopPropagation(); startEdit(); }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
          <Icon $list>{icon}</Icon>
          <div style={{ minWidth: 0, flex: 1 }}>{nameBlock}</div>
        </div>
        <Sub>{isFolder ? "—" : formatSize(entry.size)}</Sub>
        <Sub>{formatDate(entry.updatedAt)}</Sub>
        <div style={{ position: "relative" }}>
          <IconButton onClick={(e) => { e.stopPropagation(); setMenuOpen((o) => !o); }}>⋯</IconButton>
          {menu}
        </div>
      </Container>
    );
  }

  return (
    <Container ref={ref} $list={false} onClick={handleOpen} onDoubleClick={(e) => { e.stopPropagation(); startEdit(); }}>
      <TopRow>
        <Icon $list={false}>{icon}</Icon>
        <div style={{ position: "relative" }}>
          <IconButton onClick={(e) => { e.stopPropagation(); setMenuOpen((o) => !o); }}>⋯</IconButton>
          {menu}
        </div>
      </TopRow>
      <div>{nameBlock}</div>
      <Sub>{isFolder ? "Folder" : `${formatSize(entry.size)} · ${formatDate(entry.updatedAt)}`}</Sub>
    </Container>
  );
}
