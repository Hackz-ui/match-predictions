import { Router, type Request, type Response } from "express";
import { db, gameCyclesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAdmin } from "../lib/auth.js";
import { CreateCycleBody, UpdateCycleBody } from "@workspace/api-zod";

const router = Router();

router.get("/", async (_req, res) => {
  try {
    const cycles = await db.select().from(gameCyclesTable).orderBy(desc(gameCyclesTable.createdAt));
    res.json(cycles.map(c => ({
      id: c.id,
      title: c.title,
      status: c.status,
      startDate: c.startDate.toISOString(),
      endDate: c.endDate?.toISOString() ?? null,
      createdAt: c.createdAt.toISOString(),
    })));
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", requireAdmin, async (req, res) => {
  try {
    const parsed = CreateCycleBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid input" });
      return;
    }
    // Close any currently active cycle first
    await db.update(gameCyclesTable).set({ status: "closed", endDate: new Date() }).where(eq(gameCyclesTable.status, "active"));

    const [cycle] = await db.insert(gameCyclesTable).values({
      title: parsed.data.title,
      startDate: new Date(parsed.data.startDate),
      status: "active",
    }).returning();

    res.status(201).json({
      id: cycle.id,
      title: cycle.title,
      status: cycle.status,
      startDate: cycle.startDate.toISOString(),
      endDate: cycle.endDate?.toISOString() ?? null,
      createdAt: cycle.createdAt.toISOString(),
    });
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/active", async (_req, res) => {
  try {
    const [cycle] = await db.select().from(gameCyclesTable).where(eq(gameCyclesTable.status, "active"));
    if (!cycle) {
      res.status(404).json({ error: "No active cycle" });
      return;
    }
    res.json({
      id: cycle.id,
      title: cycle.title,
      status: cycle.status,
      startDate: cycle.startDate.toISOString(),
      endDate: cycle.endDate?.toISOString() ?? null,
      createdAt: cycle.createdAt.toISOString(),
    });
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", async (req: Request<{ id: string }>, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [cycle] = await db.select().from(gameCyclesTable).where(eq(gameCyclesTable.id, id));
    if (!cycle) { res.status(404).json({ error: "Not found" }); return; }
    res.json({
      id: cycle.id,
      title: cycle.title,
      status: cycle.status,
      startDate: cycle.startDate.toISOString(),
      endDate: cycle.endDate?.toISOString() ?? null,
      createdAt: cycle.createdAt.toISOString(),
    });
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:id", requireAdmin, async (req: Request<{ id: string }>, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    const parsed = UpdateCycleBody.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
    const [cycle] = await db.update(gameCyclesTable).set({
      ...(parsed.data.title ? { title: parsed.data.title } : {}),
      ...(parsed.data.status ? { status: parsed.data.status as "active" | "closed" } : {}),
    }).where(eq(gameCyclesTable.id, id)).returning();
    if (!cycle) { res.status(404).json({ error: "Not found" }); return; }
    res.json({
      id: cycle.id,
      title: cycle.title,
      status: cycle.status,
      startDate: cycle.startDate.toISOString(),
      endDate: cycle.endDate?.toISOString() ?? null,
      createdAt: cycle.createdAt.toISOString(),
    });
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/:id/close", requireAdmin, async (req: Request<{ id: string }>, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [cycle] = await db.update(gameCyclesTable).set({ status: "closed", endDate: new Date() }).where(eq(gameCyclesTable.id, id)).returning();
    if (!cycle) { res.status(404).json({ error: "Not found" }); return; }
    res.json({
      id: cycle.id,
      title: cycle.title,
      status: cycle.status,
      startDate: cycle.startDate.toISOString(),
      endDate: cycle.endDate?.toISOString() ?? null,
      createdAt: cycle.createdAt.toISOString(),
    });
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
