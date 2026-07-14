import { Router, type Request, type Response } from "express";
import { db, categoriesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAdmin } from "../lib/auth.js";

const router = Router();

router.get("/", async (_req, res) => {
  try {
    const categories = await db.select().from(categoriesTable).orderBy(categoriesTable.id);
    res.json(categories.map(c => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      icon: c.icon,
      priceGhs: parseFloat(c.priceGhs),
      priceNgn: parseFloat(c.priceNgn),
      description: c.description,
    })));
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

// Admin: update prices for a category
router.patch("/:id/price", requireAdmin, async (req: Request<{ id: string }>, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { priceGhs, priceNgn } = req.body;
    if (!priceGhs && !priceNgn) {
      res.status(400).json({ error: "At least one price is required" });
      return;
    }
    const updates: Record<string, string> = {};
    if (priceGhs !== undefined) updates.priceGhs = String(parseFloat(priceGhs));
    if (priceNgn !== undefined) updates.priceNgn = String(parseFloat(priceNgn));
    const [cat] = await db.update(categoriesTable).set(updates).where(eq(categoriesTable.id, id)).returning();
    if (!cat) { res.status(404).json({ error: "Category not found" }); return; }
    res.json({ id: cat.id, name: cat.name, priceGhs: parseFloat(cat.priceGhs), priceNgn: parseFloat(cat.priceNgn) });
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
