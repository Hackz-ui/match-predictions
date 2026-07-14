import { Router, type Request, type Response } from "express";
import { db, usersTable, paymentsTable, vipAccessTable } from "@workspace/db";
import { eq, ilike, or, sql } from "drizzle-orm";
import { requireAdmin } from "../lib/auth.js";

const router = Router();

router.get("/", requireAdmin, async (req, res) => {
  try {
    const search = req.query.search as string | undefined;
    let users;
    if (search) {
      users = await db.select().from(usersTable).where(
        or(ilike(usersTable.name, `%${search}%`), ilike(usersTable.email, `%${search}%`))
      );
    } else {
      users = await db.select().from(usersTable);
    }

    const userIds = users.map(u => u.id);
    const payments = userIds.length > 0
      ? await db.select().from(paymentsTable).where(eq(paymentsTable.status, "success"))
      : [];

    const spentMap = new Map<number, number>();
    const countMap = new Map<number, number>();
    for (const p of payments) {
      const uid = p.userId;
      spentMap.set(uid, (spentMap.get(uid) ?? 0) + parseFloat(p.amount));
      countMap.set(uid, (countMap.get(uid) ?? 0) + 1);
    }

    res.json(users.map(u => ({
      id: u.id,
      name: u.name,
      email: u.email,
      country: u.country,
      phone: u.phone ?? null,
      isAdmin: u.isAdmin,
      isBanned: u.isBanned,
      createdAt: u.createdAt.toISOString(),
      totalSpent: spentMap.get(u.id) ?? 0,
      purchaseCount: countMap.get(u.id) ?? 0,
    })));
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", requireAdmin, async (req: Request<{ id: string }>, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [u] = await db.select().from(usersTable).where(eq(usersTable.id, id));
    if (!u) { res.status(404).json({ error: "Not found" }); return; }
    const payments = await db.select().from(paymentsTable).where(eq(paymentsTable.userId, id));
    const successPayments = payments.filter(p => p.status === "success");
    const totalSpent = successPayments.reduce((sum, p) => sum + parseFloat(p.amount), 0);
    res.json({
      id: u.id,
      name: u.name,
      email: u.email,
      country: u.country,
      phone: u.phone ?? null,
      isAdmin: u.isAdmin,
      isBanned: u.isBanned,
      createdAt: u.createdAt.toISOString(),
      totalSpent,
      purchaseCount: successPayments.length,
    });
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:id/ban", requireAdmin, async (req: Request<{ id: string }>, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [u] = await db.update(usersTable).set({ isBanned: true }).where(eq(usersTable.id, id)).returning();
    if (!u) { res.status(404).json({ error: "Not found" }); return; }
    res.json({ id: u.id, name: u.name, email: u.email, country: u.country, phone: u.phone ?? null, isAdmin: u.isAdmin, isBanned: u.isBanned, createdAt: u.createdAt.toISOString(), totalSpent: 0, purchaseCount: 0 });
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:id/unban", requireAdmin, async (req: Request<{ id: string }>, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [u] = await db.update(usersTable).set({ isBanned: false }).where(eq(usersTable.id, id)).returning();
    if (!u) { res.status(404).json({ error: "Not found" }); return; }
    res.json({ id: u.id, name: u.name, email: u.email, country: u.country, phone: u.phone ?? null, isAdmin: u.isAdmin, isBanned: u.isBanned, createdAt: u.createdAt.toISOString(), totalSpent: 0, purchaseCount: 0 });
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:id", requireAdmin, async (req: Request<{ id: string }>, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.delete(vipAccessTable).where(eq(vipAccessTable.userId, id));
    await db.delete(usersTable).where(eq(usersTable.id, id));
    res.json({ message: "User deleted" });
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
