import { Router } from "express";
import { db } from "../db.js";
import {
  deleteObject,
  getReadSignedUrl,
  isStorageConfigured,
} from "../services/storage.js";

const router = Router();

async function fetchAttachmentsForNotes(noteIds) {
  if (!noteIds.length) return new Map();
  const placeholders = noteIds.map(() => "?").join(",");
  const result = await db.execute({
    sql: `SELECT id, note_id, storage_key, original_name, mime_type, size_bytes, created_at
          FROM attachments
          WHERE note_id IN (${placeholders})
          ORDER BY created_at ASC`,
    args: noteIds,
  });
  const byNote = new Map();
  for (const row of result.rows) {
    const noteId = Number(row.note_id);
    if (!byNote.has(noteId)) byNote.set(noteId, []);
    let url = null;
    if (isStorageConfigured) {
      try {
        url = await getReadSignedUrl(row.storage_key, row.original_name);
      } catch (e) {
        console.error("[notes] signing URL failed:", e.message);
      }
    }
    byNote.get(noteId).push({
      id: Number(row.id),
      original_name: row.original_name,
      mime_type: row.mime_type,
      size_bytes: Number(row.size_bytes),
      created_at: row.created_at,
      url,
    });
  }
  return byNote;
}

router.get("/", async (req, res) => {
  try {
    const notesRes = await db.execute({
      sql: "SELECT id, title, body, created_at, updated_at FROM notes WHERE user_id = ? ORDER BY updated_at DESC",
      args: [req.userId],
    });
    const noteIds = notesRes.rows.map((n) => Number(n.id));
    const byNote = await fetchAttachmentsForNotes(noteIds);
    res.json(
      notesRes.rows.map((n) => ({
        ...n,
        id: Number(n.id),
        attachments: byNote.get(Number(n.id)) || [],
      }))
    );
  } catch (e) {
    console.error("list notes error:", e);
    res.status(500).json({ error: "server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { title, body } = req.body;
    if (!title) return res.status(400).json({ error: "title required" });
    const result = await db.execute({
      sql: "INSERT INTO notes (user_id, title, body) VALUES (?, ?, ?) RETURNING *",
      args: [req.userId, title, body ?? ""],
    });
    const row = result.rows[0];
    res.status(201).json({ ...row, id: Number(row.id), attachments: [] });
  } catch (e) {
    console.error("create note error:", e);
    res.status(500).json({ error: "server error" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const result = await db.execute({
      sql: "SELECT * FROM notes WHERE id = ? AND user_id = ?",
      args: [req.params.id, req.userId],
    });
    if (!result.rows.length) return res.status(404).json({ error: "not found" });
    const note = result.rows[0];
    const byNote = await fetchAttachmentsForNotes([Number(note.id)]);
    res.json({ ...note, id: Number(note.id), attachments: byNote.get(Number(note.id)) || [] });
  } catch (e) {
    console.error("get note error:", e);
    res.status(500).json({ error: "server error" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { title, body } = req.body;
    if (!title) return res.status(400).json({ error: "title required" });
    const result = await db.execute({
      sql: `UPDATE notes
            SET title = ?, body = ?, updated_at = datetime('now')
            WHERE id = ? AND user_id = ?
            RETURNING *`,
      args: [title, body ?? "", req.params.id, req.userId],
    });
    if (!result.rows.length) return res.status(404).json({ error: "not found" });
    const note = result.rows[0];
    const byNote = await fetchAttachmentsForNotes([Number(note.id)]);
    res.json({ ...note, id: Number(note.id), attachments: byNote.get(Number(note.id)) || [] });
  } catch (e) {
    console.error("update note error:", e);
    res.status(500).json({ error: "server error" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const atts = await db.execute({
      sql: "SELECT storage_key FROM attachments WHERE note_id = ? AND user_id = ?",
      args: [req.params.id, req.userId],
    });
    await db.execute({
      sql: "DELETE FROM notes WHERE id = ? AND user_id = ?",
      args: [req.params.id, req.userId],
    });
    // Best-effort cleanup of orphaned storage objects.
    for (const row of atts.rows) {
      await deleteObject(row.storage_key);
    }
    res.status(204).end();
  } catch (e) {
    console.error("delete note error:", e);
    res.status(500).json({ error: "server error" });
  }
});

export default router;
