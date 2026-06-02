import { useCallback, useEffect, useRef, useState } from "react";
import styled from "styled-components";
import {
  listRoot,
  getFolder,
  createFolder as apiCreateFolder,
  renameFolder as apiRenameFolder,
  renameFile as apiRenameFile,
  deleteFolder as apiDeleteFolder,
  deleteFile as apiDeleteFile,
  shareFile as apiShareFile,
  search as apiSearch,
  logout as apiLogout,
  ApiError,
} from "../api/client";
import type { Entry, FileItem, FolderListing } from "../api/types";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useUploads } from "../hooks/useUploads";
import { navigate } from "../router";
import { Breadcrumbs } from "../components/Breadcrumbs";
import { EntryView } from "../components/EntryView";
import { UploadQueue } from "../components/UploadQueue";
import { PreviewModal } from "../components/PreviewModal";
import { ConfirmDialog, type ConfirmState } from "../components/ConfirmDialog";
import { Button, Input } from "../components/ui";
import { formatSize } from "../utils/format";

const Page = styled.div`min-height: 100vh; display: flex; flex-direction: column;`;
const Header = styled.header`
  display: flex; align-items: center; gap: 16px; padding: 14px 24px;
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  position: sticky; top: 0; background: ${({ theme }) => theme.colors.bg}; z-index: 50;
`;
const Logo = styled.div`font-weight: 800; font-size: 16px; letter-spacing: -0.02em; display: flex; gap: 8px;`;
const SearchWrap = styled.div`flex: 1; max-width: 420px; position: relative;
  span { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #6b7385; }
  input { padding-left: 34px; }
`;
const UserChip = styled.div`display: flex; align-items: center; gap: 12px; font-size: 13px; color: ${({ theme }) => theme.colors.textMuted};`;

const Main = styled.main`flex: 1; padding: 24px; max-width: 1280px; width: 100%; margin: 0 auto;`;
const Toolbar = styled.div`display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 18px; flex-wrap: wrap;`;
const Tools = styled.div`display: flex; align-items: center; gap: 8px;`;
const Toggle = styled.div`
  display: flex; border: 1px solid ${({ theme }) => theme.colors.border}; border-radius: ${({ theme }) => theme.radius.md}; overflow: hidden;
`;
const ToggleBtn = styled.button<{ $active: boolean }>`
  background: ${({ $active, theme }) => ($active ? theme.colors.surfaceAlt : "transparent")};
  color: ${({ $active, theme }) => ($active ? theme.colors.text : theme.colors.textMuted)};
  border: none; padding: 8px 11px; font-size: 14px;
`;

const Dropzone = styled.div<{ $drag: boolean }>`
  border: 2px dashed ${({ $drag, theme }) => ($drag ? theme.colors.primary : theme.colors.border)};
  background: ${({ $drag, theme }) => ($drag ? theme.colors.primarySoft : "transparent")};
  border-radius: ${({ theme }) => theme.radius.lg}; transition: all 0.15s ease; min-height: 360px;
  padding: 16px;
`;
const Grid = styled.div`display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px;`;
const ListHead = styled.div`
  display: grid; grid-template-columns: 1fr 110px 180px 40px; gap: 12px; padding: 8px 14px;
  font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em;
  color: ${({ theme }) => theme.colors.textFaint}; border-bottom: 1px solid ${({ theme }) => theme.colors.border};
`;
const ListBox = styled.div`border: 1px solid ${({ theme }) => theme.colors.border}; border-radius: ${({ theme }) => theme.radius.md}; overflow: hidden;`;
const Empty = styled.div`
  text-align: center; padding: 70px 20px; color: ${({ theme }) => theme.colors.textMuted};
  div.emoji { font-size: 52px; margin-bottom: 14px; }
  h3 { margin: 0 0 6px; color: ${({ theme }) => theme.colors.text}; font-size: 16px; }
  p { margin: 0 0 18px; font-size: 13.5px; }
`;
const SectionLabel = styled.div`font-size: 12px; font-weight: 600; color: ${({ theme }) => theme.colors.textFaint}; text-transform: uppercase; letter-spacing: 0.04em; margin: 6px 2px 10px;`;
const NewFolderRow = styled.div`display: flex; gap: 8px; align-items: center; margin-bottom: 14px; max-width: 360px;`;

function errMsg(e: unknown, fallback: string): string {
  return e instanceof ApiError ? e.message : fallback;
}

export function FileBrowser({ folderId }: { folderId: string | null }) {
  const { user } = useAuth();
  const { notify } = useToast();
  const [listing, setListing] = useState<FolderListing | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [view, setView] = useState<"grid" | "list">(
    () => (localStorage.getItem("fv-view") as "grid" | "list") || "grid"
  );
  const [drag, setDrag] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [preview, setPreview] = useState<FileItem | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<FileItem[] | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const dragCounter = useRef(0);

  const load = useCallback(async () => {
    try {
      setLoadError("");
      const data = folderId ? await getFolder(folderId) : await listRoot();
      setListing(data);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        apiLogout();
        navigate("/login");
        return;
      }
      setLoadError(errMsg(e, "Failed to load this folder."));
    } finally {
      setLoading(false);
    }
  }, [folderId]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const { tasks, enqueue, dismiss, clearFinished } = useUploads(
    useCallback(() => { load(); }, [load])
  );

  const setViewMode = (m: "grid" | "list") => {
    setView(m);
    localStorage.setItem("fv-view", m);
  };

  // --- search (debounced) ---
  useEffect(() => {
    const term = search.trim();
    if (!term) { setResults(null); return; }
    const t = setTimeout(async () => {
      try { setResults(await apiSearch(term)); }
      catch { setResults([]); }
    }, 250);
    return () => clearTimeout(t);
  }, [search]);

  // --- drag & drop ---
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current = 0;
    setDrag(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length) enqueue(files, folderId);
  };

  const pickFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) enqueue(Array.from(e.target.files), folderId);
    e.target.value = "";
  };

  // --- actions ---
  const createFolder = async () => {
    const name = newName.trim();
    setCreating(false);
    setNewName("");
    if (!name) return;
    const tempId = `temp_${Date.now()}`;
    setListing((l) =>
      l ? { ...l, folders: [...l.folders, { id: tempId, kind: "folder", name, parentId: folderId, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }] } : l
    );
    try {
      await apiCreateFolder(name, folderId);
      notify(`Folder "${name}" created`, "success");
      load();
    } catch (e) {
      setListing((l) => (l ? { ...l, folders: l.folders.filter((f) => f.id !== tempId) } : l));
      notify(errMsg(e, "Could not create folder"), "error");
    }
  };

  const rename = async (entry: Entry, name: string) => {
    const prev = entry.name;
    setListing((l) => {
      if (!l) return l;
      return {
        ...l,
        folders: l.folders.map((f) => (f.id === entry.id ? { ...f, name } : f)),
        files: l.files.map((f) => (f.id === entry.id ? { ...f, name } : f)),
      };
    });
    try {
      if (entry.kind === "folder") await apiRenameFolder(entry.id, name);
      else await apiRenameFile(entry.id, name);
    } catch (e) {
      setListing((l) => {
        if (!l) return l;
        return {
          ...l,
          folders: l.folders.map((f) => (f.id === entry.id ? { ...f, name: prev } : f)),
          files: l.files.map((f) => (f.id === entry.id ? { ...f, name: prev } : f)),
        };
      });
      notify(errMsg(e, "Rename failed"), "error");
    }
  };

  const askDelete = (entry: Entry) => {
    const isFolder = entry.kind === "folder";
    setConfirm({
      title: `Delete ${isFolder ? "folder" : "file"}?`,
      danger: true,
      confirmLabel: "Delete",
      message: (
        <>
          Are you sure you want to delete <strong style={{ color: "#e7e9ee" }}>{entry.name}</strong>
          {isFolder ? " and everything inside it" : ""}? This can't be undone here.
        </>
      ),
      onConfirm: () => doDelete(entry),
    });
  };

  const doDelete = async (entry: Entry) => {
    try {
      if (entry.kind === "folder") await apiDeleteFolder(entry.id);
      else await apiDeleteFile(entry.id);
      notify(`"${entry.name}" deleted`, "success");
      if (search) setSearch("");
      load();
    } catch (e) {
      notify(errMsg(e, "Delete failed"), "error");
    }
  };

  const share = async (entry: Entry) => {
    if (entry.kind !== "file") return;
    try {
      const res = await apiShareFile(entry.id);
      const shareUrl = `${location.origin}${location.pathname}#/share/${res.token}`;
      await navigator.clipboard.writeText(shareUrl).catch(() => {});
      notify("Share link copied to clipboard 🔗", "success");
      load();
    } catch (e) {
      notify(errMsg(e, "Could not create share link"), "error");
    }
  };

  const open = (entry: Entry) => {
    if (entry.kind === "folder") navigate(`/folder/${entry.id}`);
    else setPreview(entry);
  };

  const actions = { onOpen: open, onRename: rename, onDelete: askDelete, onShare: share };

  const folders = listing?.folders ?? [];
  const files = listing?.files ?? [];
  const isEmpty = folders.length === 0 && files.length === 0;
  const searching = results !== null;

  return (
    <Page>
      <Header>
        <Logo>🗄️ FileVault</Logo>
        <SearchWrap>
          <span>🔍</span>
          <Input
            placeholder="Search your files…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </SearchWrap>
        <UserChip>
          <span>{user?.email}</span>
          <Button $variant="subtle" $sm onClick={() => { apiLogout(); navigate("/login"); }}>Sign out</Button>
        </UserChip>
      </Header>

      <Main>
        <Toolbar>
          {searching ? (
            <h2 style={{ margin: 0, fontSize: 18 }}>
              Search results
              <span style={{ color: "#6b7385", fontWeight: 400, fontSize: 14 }}> · "{search}"</span>
            </h2>
          ) : (
            listing && <Breadcrumbs items={listing.breadcrumbs} />
          )}
          <Tools>
            {!searching && (
              <>
                <Button $variant="ghost" $sm onClick={() => setCreating(true)}>+ New Folder</Button>
                <Button $sm onClick={() => fileInput.current?.click()}>⬆ Upload</Button>
                <input ref={fileInput} type="file" multiple hidden onChange={pickFiles} accept="image/*,application/pdf" />
              </>
            )}
            <Toggle>
              <ToggleBtn $active={view === "grid"} onClick={() => setViewMode("grid")} title="Grid view">▦</ToggleBtn>
              <ToggleBtn $active={view === "list"} onClick={() => setViewMode("list")} title="List view">☰</ToggleBtn>
            </Toggle>
          </Tools>
        </Toolbar>

        {!searching && listing && (
          <div style={{ color: "#6b7385", fontSize: 12.5, marginBottom: 14 }}>
            {folders.length} folder{folders.length !== 1 ? "s" : ""} · {files.length} file
            {files.length !== 1 ? "s" : ""} · {formatSize(listing.totalSize)} total
          </div>
        )}

        {creating && !searching && (
          <NewFolderRow>
            <Input
              autoFocus
              placeholder="Folder name, press Enter…"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") createFolder();
                if (e.key === "Escape") { setCreating(false); setNewName(""); }
              }}
              onBlur={createFolder}
            />
          </NewFolderRow>
        )}

        {searching ? (
          results!.length === 0 ? (
            <Empty>
              <div className="emoji">🔍</div>
              <h3>No files match "{search}"</h3>
              <p>Try a different name or clear your search.</p>
              <Button $variant="ghost" onClick={() => setSearch("")}>Clear search</Button>
            </Empty>
          ) : view === "grid" ? (
            <Grid>
              {results!.map((f) => <EntryView key={f.id} entry={f} list={false} actions={actions} />)}
            </Grid>
          ) : (
            <ListBox>
              <ListHead><span>Name</span><span>Size</span><span>Modified</span><span /></ListHead>
              {results!.map((f) => <EntryView key={f.id} entry={f} list actions={actions} />)}
            </ListBox>
          )
        ) : loading ? (
          <Empty><div className="emoji">⏳</div><h3>Loading…</h3></Empty>
        ) : loadError ? (
          <Empty>
            <div className="emoji">⚠️</div>
            <h3>Couldn't load this folder</h3>
            <p>{loadError}</p>
            <Button onClick={() => { setLoading(true); load(); }}>Retry</Button>
          </Empty>
        ) : (
          <Dropzone
            $drag={drag}
            onDragEnter={(e) => { e.preventDefault(); dragCounter.current++; setDrag(true); }}
            onDragLeave={() => { dragCounter.current--; if (dragCounter.current <= 0) setDrag(false); }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={onDrop}
          >
            {isEmpty ? (
              <Empty>
                <div className="emoji">{drag ? "📥" : "🗂️"}</div>
                <h3>{drag ? "Drop to upload here" : "This folder is empty"}</h3>
                <p>Drag &amp; drop files here, or use the upload button. Images and PDFs up to 10MB.</p>
                <Button onClick={() => fileInput.current?.click()}>⬆ Upload files</Button>
              </Empty>
            ) : view === "grid" ? (
              <>
                {folders.length > 0 && <SectionLabel>Folders</SectionLabel>}
                {folders.length > 0 && (
                  <Grid style={{ marginBottom: files.length ? 22 : 0 }}>
                    {folders.map((f) => <EntryView key={f.id} entry={f} list={false} actions={actions} />)}
                  </Grid>
                )}
                {files.length > 0 && <SectionLabel>Files</SectionLabel>}
                {files.length > 0 && (
                  <Grid>
                    {files.map((f) => <EntryView key={f.id} entry={f} list={false} actions={actions} />)}
                  </Grid>
                )}
              </>
            ) : (
              <ListBox>
                <ListHead><span>Name</span><span>Size</span><span>Modified</span><span /></ListHead>
                {folders.map((f) => <EntryView key={f.id} entry={f} list actions={actions} />)}
                {files.map((f) => <EntryView key={f.id} entry={f} list actions={actions} />)}
              </ListBox>
            )}
          </Dropzone>
        )}
      </Main>

      <UploadQueue tasks={tasks} onClear={clearFinished} onDismiss={dismiss} />
      {preview && <PreviewModal file={preview} onClose={() => setPreview(null)} />}
      <ConfirmDialog state={confirm} onClose={() => setConfirm(null)} />
    </Page>
  );
}
