import { Router } from "express";
import bcrypt from "bcrypt";
import { query } from "../db.js";
import { requireAuth, signToken } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/asyncHandler.js";

const router = Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function publicUser(row) {
  return { id: row.id, name: row.name, email: row.email };
}

router.post("/register", asyncHandler(async (req, res) => {
  const rawName = req.body?.name;
  const rawEmail = req.body?.email;
  const rawPassword = req.body?.password;

  if (typeof rawName !== "string" || !rawName.trim()) {
    return res.status(400).json({ error: "Please enter your name." });
  }
  if (typeof rawEmail !== "string") {
    return res.status(400).json({ error: "Please enter a valid email." });
  }
  if (typeof rawPassword !== "string" || !rawPassword.trim() || rawPassword.length < 6) {
    return res.status(400).json({ error: "Password must be at least 6 characters." });
  }

  const name = rawName.trim();
  const email = rawEmail.trim().toLowerCase();
  const password = rawPassword;

  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: "Please enter a valid email." });

  const existing = await query("SELECT id FROM users WHERE email = $1", [email]);
  if (existing.rowCount) {
    return res.status(409).json({ error: "An account with this email already exists." });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  let inserted;
  try {
    inserted = await query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email`,
      [name, email, passwordHash]
    );
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ error: "An account with this email already exists." });
    }
    throw error;
  }

  const user = publicUser(inserted.rows[0]);
  return res.status(201).json({ user, token: signToken(user) });
}));

router.post("/login", asyncHandler(async (req, res) => {
  const rawEmail = req.body?.email;
  const rawPassword = req.body?.password;

  if (typeof rawEmail !== "string" || typeof rawPassword !== "string") {
    return res.status(400).json({ error: "Please enter your email and password." });
  }

  const email = rawEmail.trim().toLowerCase();
  const password = rawPassword;

  if (!email || !password) {
    return res.status(400).json({ error: "Please enter your email and password." });
  }

  const result = await query(
    "SELECT id, name, email, password_hash FROM users WHERE email = $1",
    [email]
  );
  const row = result.rows[0];
  const matches = row ? await bcrypt.compare(password, row.password_hash) : false;

  if (!row || !matches) {
    return res.status(401).json({ error: "Email or password is incorrect." });
  }

  const user = publicUser(row);
  return res.json({ user, token: signToken(user) });
}));

router.get("/me", requireAuth, asyncHandler(async (req, res) => {
  const result = await query("SELECT id, name, email FROM users WHERE id = $1", [req.user.id]);
  if (!result.rowCount) {
    return res.status(401).json({ error: "Please log in to continue." });
  }
  return res.json({ user: publicUser(result.rows[0]) });
}));

export default router;
