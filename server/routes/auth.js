import { Router } from "express";
import crypto from "crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { db } from "../db.js";
import { sendPasswordResetEmail } from "../services/email.js";

const router = Router();

const sign = (userId) =>
  jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "7d" });

const hashToken = (raw) =>
  crypto.createHash("sha256").update(raw).digest("hex");

router.post("/register", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: "email and password required" });
    if (password.length < 6)
      return res.status(400).json({ error: "password must be 6+ chars" });

    const normalized = email.toLowerCase().trim();

    const existing = await db.execute({
      sql: "SELECT id FROM users WHERE email = ?",
      args: [normalized],
    });
    if (existing.rows.length)
      return res.status(409).json({ error: "email already registered" });

    const hash = await bcrypt.hash(password, 10);
    const result = await db.execute({
      sql: "INSERT INTO users (email, password_hash) VALUES (?, ?) RETURNING id, email",
      args: [normalized, hash],
    });
    const user = result.rows[0];
    const id = Number(user.id);
    res.status(201).json({ token: sign(id), user: { id, email: user.email } });
  } catch (e) {
    console.error("register error:", e);
    res.status(500).json({ error: "server error" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: "email and password required" });

    const result = await db.execute({
      sql: "SELECT id, email, password_hash FROM users WHERE email = ?",
      args: [email.toLowerCase().trim()],
    });
    if (!result.rows.length)
      return res.status(401).json({ error: "invalid credentials" });

    const user = result.rows[0];
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ error: "invalid credentials" });

    const id = Number(user.id);
    res.json({ token: sign(id), user: { id, email: user.email } });
  } catch (e) {
    console.error("login error:", e);
    res.status(500).json({ error: "server error" });
  }
});

router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: "email required" });

    const normalized = email.toLowerCase().trim();
    const userResult = await db.execute({
      sql: "SELECT id, email FROM users WHERE email = ?",
      args: [normalized],
    });

    // Always respond success to prevent email enumeration.
    if (userResult.rows.length) {
      const user = userResult.rows[0];
      const userId = Number(user.id);

      // Invalidate any prior unused tokens for this user.
      await db.execute({
        sql: "UPDATE password_reset_tokens SET used_at = datetime('now') WHERE user_id = ? AND used_at IS NULL",
        args: [userId],
      });

      const rawToken = crypto.randomBytes(32).toString("hex");
      const tokenHash = hashToken(rawToken);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000)
        .toISOString()
        .replace("T", " ")
        .slice(0, 19);

      await db.execute({
        sql: "INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)",
        args: [userId, tokenHash, expiresAt],
      });

      const frontend = process.env.FRONTEND_URL || "http://localhost:5173";
      const resetUrl = `${frontend.replace(/\/$/, "")}/reset-password?token=${rawToken}`;

      await sendPasswordResetEmail({ to: user.email, resetUrl });
    }

    res.json({
      ok: true,
      message:
        "If an account with that email exists, a password reset link has been sent.",
    });
  } catch (e) {
    console.error("forgot-password error:", e);
    res.status(500).json({ error: "server error" });
  }
});

router.post("/reset-password", async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || !password)
      return res.status(400).json({ error: "token and password required" });
    if (password.length < 6)
      return res.status(400).json({ error: "password must be 6+ chars" });

    const tokenHash = hashToken(token);
    const result = await db.execute({
      sql: `SELECT id, user_id, expires_at, used_at
            FROM password_reset_tokens
            WHERE token_hash = ?`,
      args: [tokenHash],
    });

    if (!result.rows.length)
      return res.status(400).json({ error: "invalid or expired token" });

    const row = result.rows[0];
    if (row.used_at)
      return res.status(400).json({ error: "this reset link has already been used" });

    const expiresAt = new Date(row.expires_at.replace(" ", "T") + "Z");
    if (Date.now() > expiresAt.getTime())
      return res.status(400).json({ error: "this reset link has expired" });

    const hash = await bcrypt.hash(password, 10);
    await db.execute({
      sql: "UPDATE users SET password_hash = ? WHERE id = ?",
      args: [hash, row.user_id],
    });
    await db.execute({
      sql: "UPDATE password_reset_tokens SET used_at = datetime('now') WHERE id = ?",
      args: [row.id],
    });

    res.json({ ok: true, message: "Password updated. You can now log in." });
  } catch (e) {
    console.error("reset-password error:", e);
    res.status(500).json({ error: "server error" });
  }
});

export default router;
