import { Router } from "express";
import jwt from "jsonwebtoken";
import { db } from "../db.js";
import { readLocalFile, storageDriver } from "../services/storage.js";

const router = Router();

// GET /api/local-files?k=<storageKey>&t=<jwt>&n=<originalName>
// Public route; access is gated by a short-lived signed JWT in `t`.
// Only active when the storage driver is "local" (dev). In prod (GCS), this 404s.
router.get("/local-files", async (req, res) => {
  if (storageDriver !== "local") return res.status(404).end();

  const { k: storageKey, t: token } = req.query;
  if (!storageKey || !token) {
    return res.status(401).json({ error: "missing params" });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: "invalid or expired token" });
  }

  if (payload.key !== storageKey) {
    return res.status(401).json({ error: "token mismatch" });
  }

  try {
    const result = await db.execute({
      sql: "SELECT mime_type, original_name FROM attachments WHERE storage_key = ?",
      args: [storageKey],
    });
    if (!result.rows.length) return res.status(404).json({ error: "not found" });

    const att = result.rows[0];
    const buffer = await readLocalFile(storageKey);
    res.setHeader("Content-Type", att.mime_type);
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${encodeURIComponent(att.original_name)}"`
    );
    res.setHeader("Cache-Control", "private, max-age=300");
    res.send(buffer);
  } catch (e) {
    if (e.code === "ENOENT") return res.status(404).json({ error: "file missing on disk" });
    console.error("[localFiles] read failed:", e);
    res.status(500).json({ error: "server error" });
  }
});

export default router;
