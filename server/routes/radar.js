import { Router } from "express";
import { runRadarFetch, listRadarItems } from "../services/radar.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { category, limit, sinceDays } = req.query;
    const items = await listRadarItems({
      category,
      limit: limit ? parseInt(limit, 10) : 100,
      sinceDays: sinceDays ? parseInt(sinceDays, 10) : 7,
    });
    res.json({ items });
  } catch (e) {
    console.error("[radar] list failed:", e);
    res.status(500).json({ error: e.message });
  }
});

router.post("/refresh", async (_req, res) => {
  try {
    const stats = await runRadarFetch();
    res.json({ ok: true, stats });
  } catch (e) {
    console.error("[radar] refresh failed:", e);
    res.status(500).json({ ok: false, error: e.message });
  }
});

export default router;
