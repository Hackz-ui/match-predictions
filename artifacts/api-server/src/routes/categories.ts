import { Router } from "express";
import { db, categoriesTable } from "@workspace/db";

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

export default router;
