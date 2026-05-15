import { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Stack,
  TextField,
  Button,
  IconButton,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Skeleton,
  Tooltip,
  InputBase,
  Divider,
  CircularProgress,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/EditOutlined";
import DeleteIcon from "@mui/icons-material/DeleteOutlined";
import SaveIcon from "@mui/icons-material/Save";
import CloseIcon from "@mui/icons-material/Close";
import SearchIcon from "@mui/icons-material/Search";
import StickyNote2Icon from "@mui/icons-material/StickyNote2";
import AttachFileIcon from "@mui/icons-material/AttachFileOutlined";
import CloudUploadIcon from "@mui/icons-material/CloudUploadOutlined";
import api from "../api.js";
import { useToast } from "../context/ToastContext.jsx";
import FileDropZone from "../components/FileDropZone.jsx";
import AttachmentGrid from "../components/AttachmentGrid.jsx";
import PendingFileList from "../components/PendingFileList.jsx";

const formatRelative = (s) => {
  if (!s) return "";
  const d = new Date(s.replace(" ", "T") + "Z");
  if (Number.isNaN(d.getTime())) return s;
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

const formatLong = (s) => {
  if (!s) return "";
  const d = new Date(s.replace(" ", "T") + "Z");
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const EMPTY_EDITOR = {
  open: false,
  mode: "create",
  id: null,
  title: "",
  body: "",
  existingAttachments: [],
  pendingFiles: [],
  removedAttachmentIds: [],
};

export default function Notes() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [query, setQuery] = useState("");
  const [editor, setEditor] = useState(EMPTY_EDITOR);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState({ open: false, id: null });
  const [paneDragOver, setPaneDragOver] = useState(false);
  const paneDragCounter = useRef(0);
  const toast = useToast();

  const load = async (preferId) => {
    try {
      const { data } = await api.get("/api/notes");
      setNotes(data);
      if (preferId && data.some((n) => n.id === preferId)) setSelectedId(preferId);
      else if (data.length && !data.some((n) => n.id === selectedId))
        setSelectedId(data[0].id);
    } catch (e) {
      toast.error(e.response?.data?.error || "Failed to load notes");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  const pasteRef = useRef({});
  pasteRef.current = { editor, notes, setEditor, toast, load };
  useEffect(() => {
    const ACCEPT = new Set([
      "image/jpeg",
      "image/png",
      "image/gif",
      "image/webp",
      "application/pdf",
    ]);
    const MAX_BYTES = 10 * 1024 * 1024;

    const handlePaste = async (e) => {
      const items = e.clipboardData?.items;
      if (!items || items.length === 0) return;

      const files = [];
      for (let i = 0; i < items.length; i++) {
        if (items[i].kind === "file") {
          const f = items[i].getAsFile();
          if (f) files.push(f);
        }
      }
      if (files.length === 0) return;

      const valid = [];
      for (const f of files) {
        if (!ACCEPT.has(f.type)) {
          pasteRef.current.toast.error(`${f.name || "pasted file"}: unsupported type`);
          continue;
        }
        if (f.size > MAX_BYTES) {
          pasteRef.current.toast.error(`${f.name || "pasted file"}: too large (max 10 MB)`);
          continue;
        }
        valid.push(f);
      }
      if (!valid.length) return;

      e.preventDefault();
      e.stopPropagation();

      const { editor, notes, setEditor, toast, load } = pasteRef.current;
      const noun = valid.length === 1 ? "file" : "files";

      if (editor.open) {
        setEditor((s) => ({ ...s, pendingFiles: [...s.pendingFiles, ...valid] }));
        toast.success(`${valid.length} ${noun} attached`);
        return;
      }

      const target =
        notes.find((n) => n.id === selectedId) || notes[0];

      if (!target) {
        toast.warning("Create a note first, then paste");
        return;
      }

      try {
        const form = new FormData();
        valid.forEach((f) => form.append("files", f));
        await api.post(`/api/notes/${target.id}/attachments`, form, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        toast.success(`${valid.length} ${noun} attached to "${target.title}"`);
        load(target.id);
      } catch (err) {
        toast.error(err.response?.data?.error || "Upload failed");
      }
    };

    document.addEventListener("paste", handlePaste, { capture: true });
    return () =>
      document.removeEventListener("paste", handlePaste, { capture: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        (n.body || "").toLowerCase().includes(q)
    );
  }, [notes, query]);

  const selected = useMemo(
    () => notes.find((n) => n.id === selectedId) || null,
    [notes, selectedId]
  );

  const openCreate = () =>
    setEditor({ ...EMPTY_EDITOR, open: true, mode: "create" });

  const openEdit = (n) =>
    setEditor({
      ...EMPTY_EDITOR,
      open: true,
      mode: "edit",
      id: n.id,
      title: n.title,
      body: n.body,
      existingAttachments: n.attachments || [],
    });

  const closeEditor = () => setEditor((e) => ({ ...e, open: false }));

  const onFilesSelected = (valid, errors) => {
    if (errors?.length) errors.forEach((m) => toast.error(m));
    if (valid.length)
      setEditor((s) => ({ ...s, pendingFiles: [...s.pendingFiles, ...valid] }));
  };

  const removePending = (idx) =>
    setEditor((s) => ({
      ...s,
      pendingFiles: s.pendingFiles.filter((_, i) => i !== idx),
    }));

  const removeExisting = (att) =>
    setEditor((s) => ({
      ...s,
      existingAttachments: s.existingAttachments.filter((a) => a.id !== att.id),
      removedAttachmentIds: [...s.removedAttachmentIds, att.id],
    }));

  const uploadFiles = async (noteId, files) => {
    if (!files.length) return;
    const form = new FormData();
    files.forEach((f) => form.append("files", f));
    await api.post(`/api/notes/${noteId}/attachments`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  };

  const save = async () => {
    if (!editor.title.trim()) {
      toast.warning("Title is required");
      return;
    }
    setSaving(true);
    try {
      let noteId = editor.id;
      if (editor.mode === "edit") {
        await api.put(`/api/notes/${editor.id}`, { title: editor.title, body: editor.body });
        for (const id of editor.removedAttachmentIds) {
          await api.delete(`/api/attachments/${id}`);
        }
      } else {
        const { data } = await api.post("/api/notes", { title: editor.title, body: editor.body });
        noteId = data.id;
      }

      try {
        await uploadFiles(noteId, editor.pendingFiles);
      } catch (e) {
        const msg = e.response?.data?.error || "some files failed to upload";
        toast.error(msg);
      }

      toast.success(editor.mode === "edit" ? "Note updated" : "Note created");
      setEditor(EMPTY_EDITOR);
      load(noteId);
    } catch (e) {
      toast.error(e.response?.data?.error || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    const id = confirmDelete.id;
    setConfirmDelete({ open: false, id: null });
    try {
      await api.delete(`/api/notes/${id}`);
      toast.success("Note deleted");
      if (selectedId === id) setSelectedId(null);
      load();
    } catch (e) {
      toast.error(e.response?.data?.error || "Delete failed");
    }
  };

  const onPaneDragEnter = (e) => {
    if (editor.open || !selected) return;
    if (!e.dataTransfer.types?.includes("Files")) return;
    e.preventDefault();
    paneDragCounter.current += 1;
    setPaneDragOver(true);
  };
  const onPaneDragOver = (e) => {
    if (editor.open || !selected) return;
    if (e.dataTransfer.types?.includes("Files")) {
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
    }
  };
  const onPaneDragLeave = () => {
    paneDragCounter.current = Math.max(0, paneDragCounter.current - 1);
    if (paneDragCounter.current === 0) setPaneDragOver(false);
  };
  const onPaneDrop = async (e) => {
    e.preventDefault();
    paneDragCounter.current = 0;
    setPaneDragOver(false);
    if (editor.open || !selected) return;

    const files = Array.from(e.dataTransfer.files || []);
    if (!files.length) return;

    const ACCEPT = new Set([
      "image/jpeg",
      "image/png",
      "image/gif",
      "image/webp",
      "application/pdf",
    ]);
    const MAX_BYTES = 10 * 1024 * 1024;
    const valid = [];
    for (const f of files) {
      if (!ACCEPT.has(f.type)) {
        toast.error(`${f.name || "file"}: unsupported type`);
        continue;
      }
      if (f.size > MAX_BYTES) {
        toast.error(`${f.name || "file"}: too large (max 10 MB)`);
        continue;
      }
      valid.push(f);
    }
    if (!valid.length) return;

    try {
      const form = new FormData();
      valid.forEach((f) => form.append("files", f));
      await api.post(`/api/notes/${selected.id}/attachments`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const noun = valid.length === 1 ? "file" : "files";
      toast.success(`${valid.length} ${noun} attached to "${selected.title}"`);
      load(selected.id);
    } catch (err) {
      toast.error(err.response?.data?.error || "Upload failed");
    }
  };

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "300px 1fr" },
        gap: 3,
        alignItems: "start",
      }}
    >
      {/* Sidebar */}
      <Box
        sx={{
          border: "1px solid rgba(28, 25, 23, 0.06)",
          borderRadius: 3,
          overflow: "hidden",
          background: "#ffffff",
          boxShadow: "0 1px 3px rgba(28,25,23,0.04)",
        }}
      >
        <Box sx={{ p: 1.75, borderBottom: "1px solid rgba(28, 25, 23, 0.06)" }}>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              px: 1.5,
              py: 0.9,
              borderRadius: 1.5,
              background: "#faf8f4",
              border: "1px solid rgba(28,25,23,0.06)",
              transition: "border-color 0.15s ease",
              "&:focus-within": {
                borderColor: "rgba(79,70,229,0.4)",
                background: "#fff",
              },
            }}
          >
            <SearchIcon sx={{ fontSize: 18, color: "#a8a29e" }} />
            <InputBase
              placeholder="Search notes"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              sx={{
                flex: 1,
                fontSize: 14,
                color: "#1c1917",
                "& input::placeholder": { color: "#a8a29e", opacity: 1 },
              }}
            />
            {query && (
              <IconButton size="small" onClick={() => setQuery("")} sx={{ p: 0.25 }}>
                <CloseIcon sx={{ fontSize: 16 }} />
              </IconButton>
            )}
          </Box>
        </Box>

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            px: 1.75,
            py: 1.5,
          }}
        >
          <Typography variant="overline" sx={{ color: "#a8a29e" }}>
            {loading
              ? "LOADING"
              : `${filtered.length} ${filtered.length === 1 ? "NOTE" : "NOTES"}`}
          </Typography>
          <Tooltip title="New note" arrow>
            <IconButton
              size="small"
              onClick={openCreate}
              sx={{
                color: "#4f46e5",
                background: "rgba(79,70,229,0.06)",
                "&:hover": { background: "rgba(79,70,229,0.12)" },
              }}
            >
              <AddIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>
        </Box>

        <Box sx={{ maxHeight: { md: "calc(100vh - 260px)" }, overflowY: "auto", pb: 1 }}>
          {loading ? (
            <Stack spacing={0.5} sx={{ p: 1.5 }}>
              {[0, 1, 2, 3].map((i) => (
                <Box key={i} sx={{ p: 1 }}>
                  <Skeleton variant="text" width="70%" height={18} />
                  <Skeleton variant="text" width="90%" height={14} />
                </Box>
              ))}
            </Stack>
          ) : filtered.length === 0 ? (
            <Box sx={{ p: 4, textAlign: "center", color: "#a8a29e", fontSize: 13 }}>
              {query ? "No matches" : "No notes yet"}
            </Box>
          ) : (
            filtered.map((n) => {
              const active = n.id === selectedId;
              const attCount = n.attachments?.length || 0;
              return (
                <Box
                  key={n.id}
                  onClick={() => setSelectedId(n.id)}
                  sx={{
                    mx: 0.75,
                    px: 1.5,
                    py: 1.25,
                    borderRadius: 1.5,
                    cursor: "pointer",
                    background: active ? "rgba(79, 70, 229, 0.08)" : "transparent",
                    border: "1px solid",
                    borderColor: active ? "rgba(79, 70, 229, 0.15)" : "transparent",
                    transition: "background 0.12s ease",
                    "&:hover": {
                      background: active ? "rgba(79, 70, 229, 0.1)" : "rgba(28,25,23,0.03)",
                    },
                  }}
                >
                  <Typography
                    sx={{
                      fontSize: 14,
                      fontWeight: active ? 600 : 500,
                      color: active ? "#1c1917" : "#1c1917",
                      mb: 0.25,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {n.title}
                  </Typography>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 0.75,
                      fontSize: 12,
                      color: "#a8a29e",
                      overflow: "hidden",
                    }}
                  >
                    <Box component="span" sx={{ flexShrink: 0 }}>
                      {formatRelative(n.updated_at)}
                    </Box>
                    {attCount > 0 && (
                      <Box
                        component="span"
                        sx={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 0.25,
                          flexShrink: 0,
                          color: "#4f46e5",
                          fontWeight: 500,
                        }}
                      >
                        <AttachFileIcon sx={{ fontSize: 11 }} />
                        {attCount}
                      </Box>
                    )}
                    <Box
                      component="span"
                      sx={{
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      · {(n.body || "No content").slice(0, 40)}
                    </Box>
                  </Box>
                </Box>
              );
            })
          )}
        </Box>
      </Box>

      {/* Reading pane */}
      <Box
        onDragEnter={onPaneDragEnter}
        onDragOver={onPaneDragOver}
        onDragLeave={onPaneDragLeave}
        onDrop={onPaneDrop}
        sx={{ position: "relative" }}
      >
        {paneDragOver && selected && !editor.open && (
          <Box
            sx={{
              position: "absolute",
              inset: 0,
              zIndex: 5,
              borderRadius: 3,
              border: "2px dashed #4f46e5",
              background: "rgba(255, 255, 255, 0.92)",
              backdropFilter: "blur(2px)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 1.5,
              pointerEvents: "none",
              boxShadow: "0 20px 40px -16px rgba(79,70,229,0.18)",
            }}
          >
            <Box
              sx={{
                width: 64,
                height: 64,
                borderRadius: 2.5,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "linear-gradient(135deg, rgba(79,70,229,0.12) 0%, rgba(194,65,12,0.08) 100%)",
                color: "#4f46e5",
                border: "1px solid rgba(79,70,229,0.2)",
              }}
            >
              <CloudUploadIcon sx={{ fontSize: 32 }} />
            </Box>
            <Typography sx={{ color: "#1c1917", fontSize: 17, fontWeight: 600 }}>
              Drop to attach
            </Typography>
            <Typography sx={{ color: "#57534e", fontSize: 14 }}>
              Adds to “{selected.title}”
            </Typography>
          </Box>
        )}
        {loading ? (
          <Box
            sx={{
              p: 5,
              border: "1px solid rgba(28, 25, 23, 0.06)",
              borderRadius: 3,
              background: "#ffffff",
              boxShadow: "0 1px 3px rgba(28,25,23,0.04)",
            }}
          >
            <Skeleton variant="text" width="50%" height={36} />
            <Skeleton variant="text" width="30%" height={16} sx={{ mb: 3 }} />
            <Skeleton variant="text" />
            <Skeleton variant="text" />
            <Skeleton variant="text" width="80%" />
          </Box>
        ) : !selected ? (
          <EmptyState onCreate={openCreate} hasNotes={notes.length > 0} />
        ) : (
          <Box
            sx={{
              border: "1px solid rgba(28, 25, 23, 0.06)",
              borderRadius: 3,
              background: "#ffffff",
              overflow: "hidden",
              boxShadow: "0 1px 3px rgba(28,25,23,0.04)",
            }}
          >
            <Box
              sx={{
                px: 4,
                py: 3,
                borderBottom: "1px solid rgba(28, 25, 23, 0.06)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 2,
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  sx={{
                    fontFamily: '"Fraunces", serif',
                    fontSize: "1.875rem",
                    fontWeight: 500,
                    letterSpacing: "-0.02em",
                    color: "#1c1917",
                    mb: 0.5,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {selected.title}
                </Typography>
                <Typography variant="caption" sx={{ color: "#a8a29e" }}>
                  Updated {formatLong(selected.updated_at)}
                </Typography>
              </Box>
              <Stack direction="row" spacing={0.5}>
                <Tooltip title="Edit" arrow>
                  <IconButton onClick={() => openEdit(selected)} size="small">
                    <EditIcon sx={{ fontSize: 18 }} />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete" arrow>
                  <IconButton
                    onClick={() => setConfirmDelete({ open: true, id: selected.id })}
                    size="small"
                    sx={{ "&:hover": { color: "#dc2626", background: "rgba(220,38,38,0.06)" } }}
                  >
                    <DeleteIcon sx={{ fontSize: 18 }} />
                  </IconButton>
                </Tooltip>
              </Stack>
            </Box>
            <Box sx={{ px: 4, py: 3.5, minHeight: 200 }}>
              {selected.body ? (
                <Typography
                  sx={{
                    whiteSpace: "pre-wrap",
                    fontSize: "1rem",
                    color: "#292524",
                    lineHeight: 1.75,
                    fontFamily: '"Fraunces", Georgia, serif',
                    fontWeight: 400,
                  }}
                >
                  {selected.body}
                </Typography>
              ) : (
                <Typography sx={{ color: "#a8a29e", fontSize: 14, fontStyle: "italic" }}>
                  No content. Click edit to add some.
                </Typography>
              )}

              {selected.attachments?.length > 0 ? (
                <>
                  <Divider sx={{ my: 3.5 }} />
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      mb: 2,
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, color: "#57534e" }}>
                      <AttachFileIcon sx={{ fontSize: 16, color: "#4f46e5" }} />
                      <Typography variant="overline" sx={{ color: "#57534e" }}>
                        Attachments · {selected.attachments.length}
                      </Typography>
                    </Box>
                    <PasteHint />
                  </Box>
                  <AttachmentGrid attachments={selected.attachments} />
                </>
              ) : (
                <Box sx={{ mt: 3, textAlign: "right" }}>
                  <PasteHint />
                </Box>
              )}
            </Box>
          </Box>
        )}
      </Box>

      {/* Editor */}
      <Dialog
        open={editor.open}
        onClose={saving ? undefined : closeEditor}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "1.125rem",
            fontWeight: 600,
            borderBottom: "1px solid rgba(28, 25, 23, 0.06)",
            fontFamily: '"Fraunces", serif',
          }}
        >
          {editor.mode === "edit" ? "Edit note" : "New note"}
          <IconButton onClick={closeEditor} size="small" disabled={saving}>
            <CloseIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: "20px !important" }}>
          <Stack spacing={2.25}>
            <TextField
              label="Title"
              value={editor.title}
              onChange={(e) => setEditor((s) => ({ ...s, title: e.target.value }))}
              required
              autoFocus
              size="small"
              disabled={saving}
            />
            <TextField
              label="Body"
              value={editor.body}
              onChange={(e) => setEditor((s) => ({ ...s, body: e.target.value }))}
              multiline
              minRows={5}
              maxRows={14}
              size="small"
              disabled={saving}
            />

            {editor.existingAttachments.length > 0 && (
              <Box>
                <Typography variant="overline" sx={{ color: "#57534e", display: "block", mb: 1 }}>
                  Current attachments
                </Typography>
                <AttachmentGrid
                  attachments={editor.existingAttachments}
                  onDelete={saving ? null : removeExisting}
                  compact
                />
              </Box>
            )}

            {editor.pendingFiles.length > 0 && (
              <Box>
                <Typography variant="overline" sx={{ color: "#57534e", display: "block", mb: 1 }}>
                  To be uploaded
                </Typography>
                <PendingFileList files={editor.pendingFiles} onRemove={removePending} />
              </Box>
            )}

            <FileDropZone onFiles={onFilesSelected} disabled={saving} />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, borderTop: "1px solid rgba(28, 25, 23, 0.06)" }}>
          <Button onClick={closeEditor} disabled={saving}>
            Cancel
          </Button>
          <Button
            onClick={save}
            variant="contained"
            startIcon={
              saving ? <CircularProgress size={14} sx={{ color: "white" }} /> : <SaveIcon />
            }
            disabled={saving}
          >
            {saving ? "Saving…" : editor.mode === "edit" ? "Save changes" : "Create note"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete confirm */}
      <Dialog
        open={confirmDelete.open}
        onClose={() => setConfirmDelete({ open: false, id: null })}
      >
        <DialogTitle
          sx={{
            fontSize: "1.125rem",
            fontWeight: 600,
            fontFamily: '"Fraunces", serif',
          }}
        >
          Delete note?
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: "#57534e" }}>
            This permanently removes the note and all its attachments. This can't be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setConfirmDelete({ open: false, id: null })}>Cancel</Button>
          <Button
            onClick={remove}
            variant="contained"
            sx={{
              background: "linear-gradient(180deg, #ef4444 0%, #dc2626 100%)",
              boxShadow: "0 4px 12px rgba(220,38,38,0.25)",
              "&:hover": {
                background: "linear-gradient(180deg, #ef4444 0%, #b91c1c 100%)",
                boxShadow: "0 8px 16px rgba(220,38,38,0.3)",
              },
            }}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

function PasteHint() {
  return (
    <Typography
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 0.5,
        fontSize: 11.5,
        color: "#a8a29e",
      }}
    >
      Drop a file here, or paste with
      <Box
        component="kbd"
        sx={{
          fontFamily: "inherit",
          fontSize: 10.5,
          px: 0.75,
          py: 0.1,
          borderRadius: 0.75,
          border: "1px solid rgba(28,25,23,0.12)",
          background: "#fff",
          color: "#4f46e5",
          fontWeight: 600,
          boxShadow: "0 1px 0 rgba(28,25,23,0.04)",
        }}
      >
        ⌘V
      </Box>
    </Typography>
  );
}

function EmptyState({ onCreate, hasNotes }) {
  return (
    <Box
      sx={{
        textAlign: "center",
        py: 10,
        px: 3,
        border: "1px dashed rgba(28, 25, 23, 0.12)",
        borderRadius: 3,
        background:
          "linear-gradient(180deg, rgba(79, 70, 229, 0.03) 0%, transparent 100%)",
      }}
    >
      <Box
        sx={{
          width: 64,
          height: 64,
          mx: "auto",
          mb: 2.5,
          borderRadius: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, rgba(79,70,229,0.1) 0%, rgba(194,65,12,0.06) 100%)",
          color: "#4f46e5",
          border: "1px solid rgba(79,70,229,0.15)",
        }}
      >
        <StickyNote2Icon sx={{ fontSize: 30 }} />
      </Box>
      <Typography variant="h4" sx={{ mb: 1.5, fontSize: "1.5rem", color: "#1c1917" }}>
        {hasNotes ? "Select a note to read" : "No notes yet"}
      </Typography>
      <Typography sx={{ color: "#57534e", fontSize: 15, mb: 3, maxWidth: 380, mx: "auto", lineHeight: 1.6 }}>
        {hasNotes
          ? "Pick something from the list on the left."
          : "Capture a thought, attach a screenshot or PDF, and you'll always find it back."}
      </Typography>
      {!hasNotes && (
        <Button variant="contained" startIcon={<AddIcon />} onClick={onCreate}>
          Create your first note
        </Button>
      )}
    </Box>
  );
}
