import { Router } from "express";
import axios from "axios";
import crypto from "crypto";
import { db, paymentsTable, vipAccessTable, categoriesTable, gameCyclesTable, usersTable } from "@workspace/db";
import { eq, and, ilike, or, desc } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../lib/auth.js";
import { InitializePaymentBody, VerifyPaymentBody } from "@workspace/api-zod";

const router = Router();

const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY ?? "";
const GHS_TO_NGN_RATE = 40; // Fixed exchange rate

async function paystackRequest(method: string, path: string, data?: object) {
  const response = await axios({
    method,
    url: `https://api.paystack.co${path}`,
    headers: {
      Authorization: `Bearer ${PAYSTACK_SECRET}`,
      "Content-Type": "application/json",
    },
    data,
  });
  return response.data;
}

router.post("/initialize", requireAuth, async (req, res) => {
  try {
    const parsed = InitializePaymentBody.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
    const user = (req as any).user;
    const { categoryId, cycleId, country } = parsed.data;

    const [category] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, categoryId));
    if (!category) { res.status(404).json({ error: "Category not found" }); return; }

    const [cycle] = await db.select().from(gameCyclesTable).where(eq(gameCyclesTable.id, cycleId));
    if (!cycle) { res.status(404).json({ error: "Cycle not found" }); return; }
    if (cycle.status !== "active") { res.status(400).json({ error: "This game cycle is no longer active" }); return; }

    // Check if already purchased
    const [existingAccess] = await db.select().from(vipAccessTable).where(
      and(eq(vipAccessTable.userId, user.id), eq(vipAccessTable.categoryId, categoryId), eq(vipAccessTable.cycleId, cycleId))
    );
    if (existingAccess) { res.status(400).json({ error: "You already have access to this category" }); return; }

    const priceGhs = parseFloat(category.priceGhs);
    const currency = country === "NG" ? "NGN" : "GHS";
    const amount = country === "NG" ? Math.round(priceGhs * GHS_TO_NGN_RATE * 100) : Math.round(priceGhs * 100);

    if (!PAYSTACK_SECRET) {
      res.status(500).json({ error: "Payment service not configured" });
      return;
    }

    const reference = `TM-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;

    const callbackUrl = process.env.REPLIT_DOMAINS
      ? `https://${process.env.REPLIT_DOMAINS.split(",")[0]}/payment/success`
      : "http://localhost:3000/payment/success";

    const paystackRes = await paystackRequest("POST", "/transaction/initialize", {
      email: user.email,
      amount,
      currency,
      reference,
      callback_url: callbackUrl,
      metadata: {
        userId: user.id,
        categoryId,
        cycleId,
        country,
      },
    });

    if (!paystackRes.status) {
      res.status(400).json({ error: paystackRes.message ?? "Payment initialization failed" });
      return;
    }

    // Save pending payment
    const amountActual = country === "NG" ? priceGhs * GHS_TO_NGN_RATE : priceGhs;
    await db.insert(paymentsTable).values({
      userId: user.id,
      categoryId,
      cycleId,
      amount: amountActual.toFixed(2),
      currency,
      country: country as "GH" | "NG",
      status: "pending",
      reference,
    });

    res.json({
      authorizationUrl: paystackRes.data.authorization_url,
      reference: paystackRes.data.reference,
      accessCode: paystackRes.data.access_code,
    });
  } catch (err: any) {
    const msg = err?.response?.data?.message ?? err?.message ?? "Payment initialization failed";
    res.status(500).json({ error: msg });
  }
});

router.post("/verify", requireAuth, async (req, res) => {
  try {
    const parsed = VerifyPaymentBody.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
    const user = (req as any).user;
    const { reference } = parsed.data;

    // Check if already processed
    const [existingPayment] = await db.select().from(paymentsTable).where(eq(paymentsTable.reference, reference));
    if (!existingPayment) { res.status(404).json({ error: "Payment not found" }); return; }
    if (existingPayment.userId !== user.id) { res.status(403).json({ error: "Forbidden" }); return; }

    if (existingPayment.status === "success") {
      // Already verified - return existing access
      const [access] = await db.select().from(vipAccessTable).where(
        and(eq(vipAccessTable.userId, user.id), eq(vipAccessTable.categoryId, existingPayment.categoryId))
      );
      const [cat] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, existingPayment.categoryId));
      const [cycle] = await db.select().from(gameCyclesTable).where(eq(gameCyclesTable.id, existingPayment.cycleId));
      res.json({
        success: true,
        message: "Payment already verified",
        access: access ? {
          id: access.id,
          userId: access.userId,
          categoryId: access.categoryId,
          categoryName: cat?.name ?? "",
          cycleId: access.cycleId,
          cycleTitle: cycle?.title ?? "",
          grantedAt: access.grantedAt.toISOString(),
        } : null,
      });
      return;
    }

    // Verify with Paystack
    const verifyRes = await paystackRequest("GET", `/transaction/verify/${reference}`);
    if (!verifyRes.status || verifyRes.data.status !== "success") {
      await db.update(paymentsTable).set({ status: "failed" }).where(eq(paymentsTable.reference, reference));
      res.json({ success: false, message: "Payment verification failed" });
      return;
    }

    // Update payment status
    await db.update(paymentsTable).set({ status: "success", paystackData: JSON.stringify(verifyRes.data) }).where(eq(paymentsTable.reference, reference));

    // Check for existing access (prevent duplicates)
    const [existing] = await db.select().from(vipAccessTable).where(
      and(eq(vipAccessTable.userId, user.id), eq(vipAccessTable.categoryId, existingPayment.categoryId), eq(vipAccessTable.cycleId, existingPayment.cycleId))
    );

    let access = existing;
    if (!existing) {
      const [newAccess] = await db.insert(vipAccessTable).values({
        userId: user.id,
        categoryId: existingPayment.categoryId,
        cycleId: existingPayment.cycleId,
        paymentId: existingPayment.id,
      }).returning();
      access = newAccess;
    }

    const [cat] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, existingPayment.categoryId));
    const [cycle] = await db.select().from(gameCyclesTable).where(eq(gameCyclesTable.id, existingPayment.cycleId));

    res.json({
      success: true,
      message: "Payment verified — VIP access unlocked!",
      access: {
        id: access.id,
        userId: access.userId,
        categoryId: access.categoryId,
        categoryName: cat?.name ?? "",
        cycleId: access.cycleId,
        cycleTitle: cycle?.title ?? "",
        grantedAt: access.grantedAt.toISOString(),
      },
    });
  } catch (err: any) {
    const msg = err?.response?.data?.message ?? err?.message ?? "Verification failed";
    res.status(500).json({ error: msg });
  }
});

router.get("/", requireAdmin, async (req, res) => {
  try {
    const { search, status } = req.query as { search?: string; status?: string };
    let payments = await db.select({
      id: paymentsTable.id,
      userId: paymentsTable.userId,
      categoryId: paymentsTable.categoryId,
      cycleId: paymentsTable.cycleId,
      amount: paymentsTable.amount,
      currency: paymentsTable.currency,
      country: paymentsTable.country,
      status: paymentsTable.status,
      reference: paymentsTable.reference,
      createdAt: paymentsTable.createdAt,
      userName: usersTable.name,
      userEmail: usersTable.email,
      categoryName: categoriesTable.name,
    }).from(paymentsTable)
      .innerJoin(usersTable, eq(paymentsTable.userId, usersTable.id))
      .innerJoin(categoriesTable, eq(paymentsTable.categoryId, categoriesTable.id))
      .orderBy(desc(paymentsTable.createdAt));

    if (status) payments = payments.filter(p => p.status === status);
    if (search) {
      const s = search.toLowerCase();
      payments = payments.filter(p => p.reference.toLowerCase().includes(s) || p.userEmail.toLowerCase().includes(s) || p.userName.toLowerCase().includes(s));
    }

    res.json(payments.map(p => ({
      id: p.id,
      userId: p.userId,
      userEmail: p.userEmail,
      userName: p.userName,
      categoryId: p.categoryId,
      categoryName: p.categoryName,
      cycleId: p.cycleId,
      amount: parseFloat(p.amount),
      currency: p.currency,
      status: p.status,
      reference: p.reference,
      country: p.country,
      createdAt: p.createdAt.toISOString(),
    })));
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/my", requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const payments = await db.select({
      id: paymentsTable.id,
      userId: paymentsTable.userId,
      categoryId: paymentsTable.categoryId,
      cycleId: paymentsTable.cycleId,
      amount: paymentsTable.amount,
      currency: paymentsTable.currency,
      country: paymentsTable.country,
      status: paymentsTable.status,
      reference: paymentsTable.reference,
      createdAt: paymentsTable.createdAt,
      categoryName: categoriesTable.name,
    }).from(paymentsTable)
      .innerJoin(categoriesTable, eq(paymentsTable.categoryId, categoriesTable.id))
      .where(eq(paymentsTable.userId, user.id))
      .orderBy(desc(paymentsTable.createdAt));

    res.json(payments.map(p => ({
      id: p.id,
      userId: p.userId,
      userEmail: user.email,
      userName: user.name,
      categoryId: p.categoryId,
      categoryName: p.categoryName,
      cycleId: p.cycleId,
      amount: parseFloat(p.amount),
      currency: p.currency,
      status: p.status,
      reference: p.reference,
      country: p.country,
      createdAt: p.createdAt.toISOString(),
    })));
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

// Paystack webhook
router.post("/webhook", async (req, res) => {
  try {
    const hash = crypto.createHmac("sha512", PAYSTACK_SECRET).update(JSON.stringify(req.body)).digest("hex");
    if (hash !== req.headers["x-paystack-signature"]) {
      res.status(400).json({ error: "Invalid signature" });
      return;
    }

    const event = req.body;
    if (event.event === "charge.success") {
      const reference = event.data.reference;
      const [payment] = await db.select().from(paymentsTable).where(eq(paymentsTable.reference, reference));
      if (payment && payment.status === "pending") {
        await db.update(paymentsTable).set({ status: "success", paystackData: JSON.stringify(event.data) }).where(eq(paymentsTable.reference, reference));
        // Grant VIP access
        const [existing] = await db.select().from(vipAccessTable).where(
          and(eq(vipAccessTable.userId, payment.userId), eq(vipAccessTable.categoryId, payment.categoryId), eq(vipAccessTable.cycleId, payment.cycleId))
        );
        if (!existing) {
          await db.insert(vipAccessTable).values({
            userId: payment.userId,
            categoryId: payment.categoryId,
            cycleId: payment.cycleId,
            paymentId: payment.id,
          });
        }
      }
    }
    res.json({ message: "OK" });
  } catch {
    res.json({ message: "OK" }); // Always 200 for webhooks
  }
});

export default router;
