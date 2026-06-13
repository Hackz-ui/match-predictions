import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { createSession, deleteSession, requireAuth, ADMIN_EMAIL } from "../lib/auth.js";
import {
  RegisterBody,
  LoginBody,
} from "@workspace/api-zod";

const router = Router();

router.post("/register", async (req, res) => {
  try {
    const parsed = RegisterBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid input" });
      return;
    }
    const { name, email, password, country, phone } = parsed.data;

    const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email));
    if (existing) {
      res.status(400).json({ error: "Email already in use" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const isAdmin = email === ADMIN_EMAIL;

    const [user] = await db.insert(usersTable).values({
      name,
      email,
      passwordHash,
      phone: phone ?? null,
      country: country as "GH" | "NG",
      isAdmin,
    }).returning();

    const token = createSession(user.id);
    res.status(201).json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        country: user.country,
        isAdmin: user.isAdmin,
        isBanned: user.isBanned,
        createdAt: user.createdAt.toISOString(),
      },
      token,
    });
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const parsed = LoginBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid input" });
      return;
    }
    const { email, password } = parsed.data;
    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email));
    if (!user) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    if (user.isBanned) {
      res.status(401).json({ error: "Account suspended" });
      return;
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    // Ensure admin status is synced
    if (user.email === ADMIN_EMAIL && !user.isAdmin) {
      await db.update(usersTable).set({ isAdmin: true }).where(eq(usersTable.id, user.id));
      user.isAdmin = true;
    }

    const token = createSession(user.id);
    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        country: user.country,
        isAdmin: user.isAdmin,
        isBanned: user.isBanned,
        createdAt: user.createdAt.toISOString(),
      },
      token,
    });
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/logout", requireAuth, (req, res) => {
  const token = req.headers.authorization?.slice(7);
  if (token) deleteSession(token);
  res.json({ message: "Logged out" });
});

router.get("/me", requireAuth, (req, res) => {
  const user = (req as any).user;
  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    country: user.country,
    isAdmin: user.isAdmin,
    isBanned: user.isBanned,
    createdAt: user.createdAt.toISOString(),
  });
});

export default router;
