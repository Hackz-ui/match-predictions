import { Router, type Request, type Response } from "express";
import { db, predictionsTable, categoriesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAdmin, optionalAuth } from "../lib/auth.js";
import {
  CreatePredictionBody,
  UpdatePredictionBody,
  SetPredictionResultBody,
  SetPredictionVisibilityBody,
  ListPredictionsQueryParams,
} from "@workspace/api-zod";

const router = Router();

function formatPrediction(p: any, category: any) {
  return {
    id: p.id,
    title: p.title,
    content: p.content,
    tip: p.tip ?? null,
    odds: p.odds ?? null,
    match: p.match ?? null,
    categoryId: p.categoryId,
    categoryName: category?.name ?? "",
    categoryIcon: category?.icon ?? "",
    cycleId: p.cycleId ?? null,
    cycleTitle: null,
    isFree: p.isFree,
    isVisible: p.isVisible,
    isPublished: p.isPublished,
    result: p.result ?? null,
    scheduledAt: p.scheduledAt?.toISOString() ?? null,
    createdAt: p.createdAt.toISOString(),
  };
}

// GET /predictions — public list (admins see all; users see published+visible only)
router.get("/", optionalAuth, async (req, res) => {
  try {
    const params = ListPredictionsQueryParams.safeParse(req.query);
    const user = (req as any).user;
    const isAdmin = user?.isAdmin === true;

    const conditions: any[] = [];
    if (params.success && params.data.categoryId) {
      conditions.push(eq(predictionsTable.categoryId, Number(params.data.categoryId)));
    }
    if (params.success && params.data.cycleId) {
      conditions.push(eq(predictionsTable.cycleId, Number(params.data.cycleId)));
    }
    if (params.success && params.data.isFree !== undefined) {
      const isFreeVal = params.data.isFree === "true" as any || params.data.isFree === true;
      conditions.push(eq(predictionsTable.isFree, isFreeVal));
    }

    // Non-admins only see published + visible predictions
    if (!isAdmin) {
      conditions.push(eq(predictionsTable.isPublished, true));
      conditions.push(eq(predictionsTable.isVisible, true));
    }

    const predictions = await db.query.predictionsTable.findMany({
      where: conditions.length > 0 ? and(...conditions) : undefined,
      orderBy: (t, { desc }) => [desc(t.createdAt)],
    });
    const categories = await db.select().from(categoriesTable);
    const catMap = new Map(categories.map(c => [c.id, c]));
    res.json(predictions.map(p => formatPrediction(p, catMap.get(p.categoryId))));
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /predictions
router.post("/", requireAdmin, async (req, res) => {
  try {
    const parsed = CreatePredictionBody.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
    const d = parsed.data;
    const [p] = await db.insert(predictionsTable).values({
      title: d.title,
      content: d.content,
      tip: d.tip ?? null,
      odds: d.odds ?? null,
      match: d.match ?? null,
      categoryId: d.categoryId,
      cycleId: d.cycleId ?? null,
      isFree: d.isFree,
      isVisible: d.isVisible ?? true,
      isPublished: d.isPublished ?? false,
      scheduledAt: d.scheduledAt ? new Date(d.scheduledAt) : null,
    }).returning();
    const [cat] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, p.categoryId));
    res.status(201).json(formatPrediction(p, cat));
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", async (req: Request<{ id: string }>, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [p] = await db.select().from(predictionsTable).where(eq(predictionsTable.id, id));
    if (!p) { res.status(404).json({ error: "Not found" }); return; }
    const [cat] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, p.categoryId));
    res.json(formatPrediction(p, cat));
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:id", requireAdmin, async (req: Request<{ id: string }>, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    const parsed = UpdatePredictionBody.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
    const d = parsed.data;
    const updates: any = {};
    if (d.title !== undefined) updates.title = d.title;
    if (d.content !== undefined) updates.content = d.content;
    if (d.tip !== undefined) updates.tip = d.tip;
    if (d.odds !== undefined) updates.odds = d.odds;
    if (d.match !== undefined) updates.match = d.match;
    if (d.categoryId !== undefined) updates.categoryId = d.categoryId;
    if (d.cycleId !== undefined) updates.cycleId = d.cycleId;
    if (d.isFree !== undefined) updates.isFree = d.isFree;
    if (d.isVisible !== undefined) updates.isVisible = d.isVisible;
    if (d.isPublished !== undefined) updates.isPublished = d.isPublished;
    if (d.scheduledAt !== undefined) updates.scheduledAt = d.scheduledAt ? new Date(d.scheduledAt) : null;
    const [p] = await db.update(predictionsTable).set(updates).where(eq(predictionsTable.id, id)).returning();
    if (!p) { res.status(404).json({ error: "Not found" }); return; }
    const [cat] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, p.categoryId));
    res.json(formatPrediction(p, cat));
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:id", requireAdmin, async (req: Request<{ id: string }>, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.delete(predictionsTable).where(eq(predictionsTable.id, id));
    res.json({ message: "Deleted" });
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /predictions/:id/result — marks result AND makes it visible to users
router.patch("/:id/result", requireAdmin, async (req: Request<{ id: string }>, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    const parsed = SetPredictionResultBody.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
    // When admin confirms a result, auto-publish and make visible
    const [p] = await db.update(predictionsTable)
      .set({
        result: parsed.data.result as "won" | "lost",
        isPublished: true,
        isVisible: true,
      })
      .where(eq(predictionsTable.id, id))
      .returning();
    if (!p) { res.status(404).json({ error: "Not found" }); return; }
    const [cat] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, p.categoryId));
    res.json(formatPrediction(p, cat));
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:id/visibility", requireAdmin, async (req: Request<{ id: string }>, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    const parsed = SetPredictionVisibilityBody.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
    const [p] = await db.update(predictionsTable)
      .set({ isVisible: parsed.data.isVisible })
      .where(eq(predictionsTable.id, id))
      .returning();
    if (!p) { res.status(404).json({ error: "Not found" }); return; }
    const [cat] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, p.categoryId));
    res.json(formatPrediction(p, cat));
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
