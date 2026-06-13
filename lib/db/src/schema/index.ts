import { pgTable, serial, text, integer, boolean, timestamp, numeric, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const countryEnum = pgEnum("country", ["GH", "NG"]);
export const paymentStatusEnum = pgEnum("payment_status", ["pending", "success", "failed"]);
export const resultEnum = pgEnum("result", ["won", "lost"]);
export const cycleStatusEnum = pgEnum("cycle_status", ["active", "closed"]);
export const notifTypeEnum = pgEnum("notif_type", ["announcement", "popup"]);

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  phone: text("phone"),
  country: countryEnum("country").notNull().default("GH"),
  isAdmin: boolean("is_admin").notNull().default(false),
  isBanned: boolean("is_banned").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const categoriesTable = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  icon: text("icon").notNull(),
  priceGhs: numeric("price_ghs", { precision: 10, scale: 2 }).notNull(),
  priceNgn: numeric("price_ngn", { precision: 10, scale: 2 }).notNull(),
  description: text("description").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const gameCyclesTable = pgTable("game_cycles", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  status: cycleStatusEnum("status").notNull().default("active"),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const predictionsTable = pgTable("predictions", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  tip: text("tip"),
  odds: text("odds"),
  match: text("match"),
  categoryId: integer("category_id").notNull().references(() => categoriesTable.id),
  cycleId: integer("cycle_id").references(() => gameCyclesTable.id),
  isFree: boolean("is_free").notNull().default(false),
  isVisible: boolean("is_visible").notNull().default(true),
  isPublished: boolean("is_published").notNull().default(false),
  result: resultEnum("result"),
  scheduledAt: timestamp("scheduled_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const paymentsTable = pgTable("payments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  categoryId: integer("category_id").notNull().references(() => categoriesTable.id),
  cycleId: integer("cycle_id").notNull().references(() => gameCyclesTable.id),
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").notNull(),
  country: countryEnum("country").notNull().default("GH"),
  status: paymentStatusEnum("status").notNull().default("pending"),
  reference: text("reference").notNull().unique(),
  paystackData: text("paystack_data"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const vipAccessTable = pgTable("vip_access", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  categoryId: integer("category_id").notNull().references(() => categoriesTable.id),
  cycleId: integer("cycle_id").notNull().references(() => gameCyclesTable.id),
  paymentId: integer("payment_id").references(() => paymentsTable.id),
  grantedAt: timestamp("granted_at").defaultNow().notNull(),
});

export const notificationsTable = pgTable("notifications", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  type: notifTypeEnum("type").notNull().default("announcement"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const userNotificationsTable = pgTable("user_notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  notificationId: integer("notification_id").notNull().references(() => notificationsTable.id),
  isRead: boolean("is_read").notNull().default(false),
});

export const auditLogsTable = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => usersTable.id),
  action: text("action").notNull(),
  entity: text("entity"),
  entityId: integer("entity_id"),
  details: text("details"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type User = typeof usersTable.$inferSelect;
export type Category = typeof categoriesTable.$inferSelect;
export type GameCycle = typeof gameCyclesTable.$inferSelect;
export type Prediction = typeof predictionsTable.$inferSelect;
export type Payment = typeof paymentsTable.$inferSelect;
export type VipAccess = typeof vipAccessTable.$inferSelect;
export type Notification = typeof notificationsTable.$inferSelect;

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, createdAt: true });
export const insertCategorySchema = createInsertSchema(categoriesTable).omit({ id: true, createdAt: true });
export const insertPredictionSchema = createInsertSchema(predictionsTable).omit({ id: true, createdAt: true });
export const insertPaymentSchema = createInsertSchema(paymentsTable).omit({ id: true, createdAt: true });
export const insertVipAccessSchema = createInsertSchema(vipAccessTable).omit({ id: true, grantedAt: true });
