import { Router } from "express";
import { db, usersTable, paymentsTable, predictionsTable, vipAccessTable, gameCyclesTable, categoriesTable } from "@workspace/db";
import { eq, gte, and, sql } from "drizzle-orm";
import { requireAdmin } from "../lib/auth.js";

const router = Router();

router.get("/dashboard", requireAdmin, async (_req, res) => {
  try {
    const [userCount] = await db.select({ count: sql<number>`count(*)` }).from(usersTable);
    const [vipCount] = await db.select({ count: sql<number>`count(distinct user_id)` }).from(vipAccessTable);
    const [activePredCount] = await db.select({ count: sql<number>`count(*)` }).from(predictionsTable).where(and(eq(predictionsTable.isPublished, true), eq(predictionsTable.isVisible, true)));

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const payments = await db.select().from(paymentsTable).where(eq(paymentsTable.status, "success"));
    const todayPayments = payments.filter(p => p.createdAt >= today);
    const todayRevenue = todayPayments.reduce((s, p) => s + parseFloat(p.amount), 0);
    const totalRevenue = payments.reduce((s, p) => s + parseFloat(p.amount), 0);

    const recentPayments = await db.select().from(paymentsTable).orderBy(sql`created_at desc`).limit(10);

    const [activeCycle] = await db.select().from(gameCyclesTable).where(eq(gameCyclesTable.status, "active"));

    res.json({
      totalUsers: Number(userCount.count),
      totalVipUsers: Number(vipCount.count),
      todayRevenue,
      totalRevenue,
      activePredictions: Number(activePredCount.count),
      recentPaymentsCount: recentPayments.filter(p => p.status === "success").length,
      activeCycleTitle: activeCycle?.title ?? null,
    });
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/revenue", requireAdmin, async (_req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const payments = await db.select().from(paymentsTable).where(and(eq(paymentsTable.status, "success"), gte(paymentsTable.createdAt, thirtyDaysAgo)));

    const byDay = new Map<string, { amount: number; count: number }>();
    for (const p of payments) {
      const date = p.createdAt.toISOString().split("T")[0];
      const existing = byDay.get(date) ?? { amount: 0, count: 0 };
      byDay.set(date, { amount: existing.amount + parseFloat(p.amount), count: existing.count + 1 });
    }

    const result = Array.from(byDay.entries())
      .map(([date, { amount, count }]) => ({ date, amount, count }))
      .sort((a, b) => a.date.localeCompare(b.date));

    res.json(result);
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/categories", requireAdmin, async (_req, res) => {
  try {
    const payments = await db.select().from(paymentsTable).where(eq(paymentsTable.status, "success"));
    const categories = await db.select().from(categoriesTable);
    const catMap = new Map(categories.map(c => [c.id, c]));

    const statsMap = new Map<number, { revenue: number; purchases: number }>();
    for (const p of payments) {
      const existing = statsMap.get(p.categoryId) ?? { revenue: 0, purchases: 0 };
      statsMap.set(p.categoryId, { revenue: existing.revenue + parseFloat(p.amount), purchases: existing.purchases + 1 });
    }

    const result = categories.map(c => ({
      categoryId: c.id,
      categoryName: c.name,
      revenue: statsMap.get(c.id)?.revenue ?? 0,
      purchases: statsMap.get(c.id)?.purchases ?? 0,
    }));
    res.json(result);
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
