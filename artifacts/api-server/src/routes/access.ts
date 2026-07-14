import { Router, type Request, type Response } from "express";
import { db, vipAccessTable, categoriesTable, gameCyclesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../lib/auth.js";
import { GrantAccessBody } from "@workspace/api-zod";

const router = Router();

function formatAccess(a: any, cat: any, cycle: any) {
  return {
    id: a.id,
    userId: a.userId,
    categoryId: a.categoryId,
    categoryName: cat?.name ?? "",
    categoryIcon: cat?.icon ?? "",
    cycleId: a.cycleId,
    cycleTitle: cycle?.title ?? "",
    grantedAt: a.grantedAt.toISOString(),
    createdAt: a.grantedAt.toISOString(),
  };
}

router.get("/my", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const accesses = await db.select().from(vipAccessTable).where(eq(vipAccessTable.userId, user.id));
    const categories = await db.select().from(categoriesTable);
    const cycles = await db.select().from(gameCyclesTable);
    const catMap = new Map(categories.map(c => [c.id, c]));
    const cycleMap = new Map(cycles.map(c => [c.id, c]));
    res.json(accesses.map(a => formatAccess(a, catMap.get(a.categoryId), cycleMap.get(a.cycleId))));
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

// Single grant
router.post("/grant", requireAdmin, async (req, res) => {
  try {
    const parsed = GrantAccessBody.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
    const { userId, categoryId, cycleId } = parsed.data;

    const [existing] = await db.select().from(vipAccessTable).where(
      and(eq(vipAccessTable.userId, userId), eq(vipAccessTable.categoryId, categoryId), eq(vipAccessTable.cycleId, cycleId))
    );
    if (existing) {
      res.status(400).json({ error: "Access already granted" });
      return;
    }

    const [a] = await db.insert(vipAccessTable).values({ userId, categoryId, cycleId }).returning();
    const [cat] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, categoryId));
    const [cycle] = await db.select().from(gameCyclesTable).where(eq(gameCyclesTable.id, cycleId));
    res.status(201).json(formatAccess(a, cat, cycle));
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

// Bulk grant: multiple categories at once
router.post("/grant-bulk", requireAdmin, async (req, res) => {
  try {
    const { userId, categoryIds, cycleId } = req.body;
    if (!userId || !Array.isArray(categoryIds) || !cycleId) {
      res.status(400).json({ error: "userId, categoryIds[], and cycleId are required" });
      return;
    }
    const granted = [];
    const categories = await db.select().from(categoriesTable);
    const catMap = new Map(categories.map(c => [c.id, c]));
    const [cycle] = await db.select().from(gameCyclesTable).where(eq(gameCyclesTable.id, cycleId));

    for (const categoryId of categoryIds) {
      const [existing] = await db.select().from(vipAccessTable).where(
        and(eq(vipAccessTable.userId, userId), eq(vipAccessTable.categoryId, categoryId), eq(vipAccessTable.cycleId, cycleId))
      );
      if (!existing) {
        const [a] = await db.insert(vipAccessTable).values({ userId, categoryId, cycleId }).returning();
        granted.push(formatAccess(a, catMap.get(categoryId), cycle));
      }
    }
    res.status(201).json({ granted, count: granted.length });
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get VIP accesses for a specific user (admin)
router.get("/user/:userId", requireAdmin, async (req: Request<{ userId: string }>, res: Response) => {
  try {
    const userId = parseInt(req.params.userId, 10);
    const accesses = await db.select().from(vipAccessTable).where(eq(vipAccessTable.userId, userId));
    const categories = await db.select().from(categoriesTable);
    const cycles = await db.select().from(gameCyclesTable);
    const catMap = new Map(categories.map(c => [c.id, c]));
    const cycleMap = new Map(cycles.map(c => [c.id, c]));
    res.json(accesses.map(a => formatAccess(a, catMap.get(a.categoryId), cycleMap.get(a.cycleId))));
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:id", requireAdmin, async (req: Request<{ id: string }>, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.delete(vipAccessTable).where(eq(vipAccessTable.id, id));
    res.json({ message: "Access revoked" });
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
