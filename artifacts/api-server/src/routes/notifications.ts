import { Router } from "express";
import { db, notificationsTable, userNotificationsTable, usersTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAdmin, requireAuth } from "../lib/auth.js";
import { SendNotificationBody } from "@workspace/api-zod";

const router = Router();

router.post("/send", requireAdmin, async (req, res) => {
  try {
    const parsed = SendNotificationBody.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
    const [notif] = await db.insert(notificationsTable).values({
      title: parsed.data.title,
      message: parsed.data.message,
      type: (parsed.data.type as "announcement" | "popup") ?? "announcement",
    }).returning();

    // Create user_notifications for all users
    const users = await db.select({ id: usersTable.id }).from(usersTable);
    if (users.length > 0) {
      await db.insert(userNotificationsTable).values(
        users.map(u => ({ userId: u.id, notificationId: notif.id }))
      );
    }

    res.json({ message: "Notification sent" });
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const userNotifs = await db.select({
      id: notificationsTable.id,
      title: notificationsTable.title,
      message: notificationsTable.message,
      type: notificationsTable.type,
      isRead: userNotificationsTable.isRead,
      createdAt: notificationsTable.createdAt,
    }).from(userNotificationsTable)
      .innerJoin(notificationsTable, eq(userNotificationsTable.notificationId, notificationsTable.id))
      .where(eq(userNotificationsTable.userId, user.id))
      .orderBy(desc(notificationsTable.createdAt))
      .limit(20);

    res.json(userNotifs.map(n => ({
      id: n.id,
      title: n.title,
      message: n.message,
      type: n.type,
      isRead: n.isRead,
      createdAt: n.createdAt.toISOString(),
    })));
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
