import { Router } from "express";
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
    cycleId: a.cycleId,
    cycleTitle: cycle?.title ?? "",
    grantedAt: a.grantedAt.toISOString(),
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

router.post("/grant", requireAdmin, async (req, res) => {
  try {
    const parsed = GrantAccessBody.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
    const { userId, categoryId, cycleId } = parsed.data;

    // Prevent duplicates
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

router.delete("/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(vipAccessTable).where(eq(vipAccessTable.id, id));
    res.json({ message: "Access revoked" });
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
