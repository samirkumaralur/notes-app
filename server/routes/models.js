import { Router } from "express";
import { db } from "../db.js";
import { generateCatalog } from "../services/modelGenerator.js";

const router = Router();

// POST /api/models/generate  body: { period: "week" | "month" }
// Streams newline-delimited JSON (NDJSON) progress events as work happens, then
// a final {type: "done", catalog, meta} event. On failure emits {type: "error"}.
router.post("/generate", async (req, res) => {
  const period = req.body?.period === "week" ? "week" : "month";

  res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("X-Accel-Buffering", "no"); // disable nginx/proxy buffering
  res.flushHeaders?.();

  const write = (obj) => {
    try {
      res.write(JSON.stringify(obj) + "\n");
    } catch (_e) {
      // client disconnected — nothing to do
    }
  };

  // Heartbeat every 10s so proxies/load balancers don't time out during long Claude calls.
  const heartbeat = setInterval(() => write({ type: "heartbeat", t: Date.now() }), 10000);

  try {
    const { catalog, meta } = await generateCatalog({
      period,
      onProgress: (event) => write(event),
    });
    write({ type: "done", catalog, meta });
  } catch (e) {
    console.error("[models] generate failed:", e.message);
    write({ type: "error", message: e.message, status: e.status || 500 });
  } finally {
    clearInterval(heartbeat);
    res.end();
  }
});

// POST /api/models/snapshots  body: { title?, period, catalog }
router.post("/snapshots", async (req, res) => {
  try {
    const { title, period, catalog } = req.body || {};
    if (!catalog || typeof catalog !== "object") {
      return res.status(400).json({ error: "catalog is required" });
    }
    const finalPeriod = ["week", "month"].includes(period) ? period : "month";
    const stamp = new Date().toISOString().replace("T", " ").slice(0, 19);
    const finalTitle = (title && String(title).trim()) || `Snapshot · ${stamp}`;

    const result = await db.execute({
      sql: `INSERT INTO model_snapshots (title, period, payload_json) VALUES (?, ?, ?)`,
      args: [finalTitle, finalPeriod, JSON.stringify(catalog)],
    });
    const id = Number(result.lastInsertRowid);
    res.json({ id, title: finalTitle, period: finalPeriod, created_at: new Date().toISOString() });
  } catch (e) {
    console.error("[models] save failed:", e);
    res.status(500).json({ error: e.message });
  }
});

// GET /api/models/snapshots  → list (no payloads)
router.get("/snapshots", async (_req, res) => {
  try {
    const result = await db.execute(
      `SELECT id, title, period, created_at FROM model_snapshots ORDER BY datetime(created_at) DESC LIMIT 100`
    );
    res.json({ snapshots: result.rows });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/models/snapshots/:id  → full payload
router.get("/snapshots/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ error: "invalid id" });
    const result = await db.execute({
      sql: `SELECT id, title, period, payload_json, created_at FROM model_snapshots WHERE id = ?`,
      args: [id],
    });
    if (!result.rows.length) return res.status(404).json({ error: "not found" });
    const row = result.rows[0];
    res.json({
      id: row.id,
      title: row.title,
      period: row.period,
      created_at: row.created_at,
      catalog: JSON.parse(row.payload_json),
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// DELETE /api/models/snapshots/:id
router.delete("/snapshots/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ error: "invalid id" });
    await db.execute({ sql: `DELETE FROM model_snapshots WHERE id = ?`, args: [id] });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
