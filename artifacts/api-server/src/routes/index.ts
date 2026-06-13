import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth.js";
import categoriesRouter from "./categories.js";
import cyclesRouter from "./cycles.js";
import predictionsRouter from "./predictions.js";
import paymentsRouter from "./payments.js";
import accessRouter from "./access.js";
import usersRouter from "./users.js";
import analyticsRouter from "./analytics.js";
import notificationsRouter from "./notifications.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/categories", categoriesRouter);
router.use("/cycles", cyclesRouter);
router.use("/predictions", predictionsRouter);
router.use("/payments", paymentsRouter);
router.use("/paystack", paymentsRouter);
router.use("/access", accessRouter);
router.use("/users", usersRouter);
router.use("/analytics", analyticsRouter);
router.use("/notifications", notificationsRouter);

export default router;
