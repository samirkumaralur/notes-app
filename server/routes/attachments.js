import { Router } from "express";
import multer from "multer";
import crypto from "crypto";
import path from "path";
import { db } from "../db.js";
import {
  uploadBuffer,
  deleteObject,
  getReadSignedUrl,
  isStorageConfigured,
} from "../services/storage.js";

const router = Router();

const ALLOWED_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "application/pdf",
]);
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_FILES_PER_UPLOAD = 10;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: MAX_FILES_PER_UPLOAD },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      return cb(Object.assign(new Error("unsupported_type"), { code: "UNSUPPORTED_TYPE" }));
    }
    cb(null, true);
  },
});

function requireStorage(_req, res, next) {
  if (!isStorageConfigured) {
    return res.status(503).json({
      error:
        "Attachments are not configured yet. Set GCP_PROJECT_ID, GCS_BUCKET_NAME and GOOGLE_APPLICATION_CREDENTIALS in server/.env.",
    });
  }
  next();
}

// POST /api/notes/:noteId/attachments  (multipart, field name "files")
router.post(
  "/notes/:noteId/attachments",
  requireStorage,
  (req, res, next) =>
    upload.array("files", MAX_FILES_PER_UPLOAD)(req, res, (err) => {
      if (err) {
        if (err.code === "LIMIT_FILE_SIZE")
          return res.status(413).json({ error: "file too large (max 10 MB)" });
        if (err.code === "UNSUPPORTED_TYPE")
          return res
            .status(415)
            .json({ error: "unsupported file type — images and PDFs only" });
        if (err.code === "LIMIT_FILE_COUNT")
          return res.status(400).json({ error: "too many files (max 10 per upload)" });
        return res.status(400).json({ error: err.message });
      }
      next();
    }),
  async (req, res) => {
    try {
      const noteId = Number(req.params.noteId);
      const noteResult = await db.execute({
        sql: "SELECT id FROM notes WHERE id = ? AND user_id = ?",
        args: [noteId, req.userId],
      });
      if (!noteResult.rows.length) return res.status(404).json({ error: "note not found" });

      const files = req.files || [];
      if (files.length === 0)
        return res.status(400).json({ error: "no files uploaded" });

      const saved = [];
      for (const file of files) {
        const ext = path.extname(file.originalname).toLowerCase().slice(0, 8);
        const storageKey = `u${req.userId}/${crypto.randomUUID()}${ext}`;

        await uploadBuffer(storageKey, file.buffer, file.mimetype);

        const result = await db.execute({
          sql: `INSERT INTO attachments
                (note_id, user_id, storage_key, original_name, mime_type, size_bytes)
                VALUES (?, ?, ?, ?, ?, ?)
                RETURNING *`,
          args: [
            noteId,
            req.userId,
            storageKey,
            file.originalname,
            file.mimetype,
            file.size,
          ],
        });
        const row = result.rows[0];
        const url = await getReadSignedUrl(row.storage_key, row.original_name);
        saved.push({
          id: Number(row.id),
          original_name: row.original_name,
          mime_type: row.mime_type,
          size_bytes: Number(row.size_bytes),
          created_at: row.created_at,
          url,
        });
      }

      await db.execute({
        sql: "UPDATE notes SET updated_at = datetime('now') WHERE id = ?",
        args: [noteId],
      });

      res.status(201).json(saved);
    } catch (e) {
      console.error("upload error:", e);
      res.status(e.statusCode || 500).json({ error: e.message || "upload failed" });
    }
  }
);

// DELETE /api/attachments/:id
router.delete("/attachments/:id", requireStorage, async (req, res) => {
  try {
    const result = await db.execute({
      sql: "SELECT storage_key, note_id FROM attachments WHERE id = ? AND user_id = ?",
      args: [req.params.id, req.userId],
    });
    if (!result.rows.length) return res.status(404).json({ error: "not found" });

    const { storage_key, note_id } = result.rows[0];
    await db.execute({
      sql: "DELETE FROM attachments WHERE id = ?",
      args: [req.params.id],
    });
    await deleteObject(storage_key);
    await db.execute({
      sql: "UPDATE notes SET updated_at = datetime('now') WHERE id = ?",
      args: [note_id],
    });
    res.status(204).end();
  } catch (e) {
    console.error("delete attachment error:", e);
    res.status(500).json({ error: "server error" });
  }
});

export default router;
