import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import cardsRouter from "./cards";
import billsRouter from "./bills";
import dashboardRouter from "./dashboard";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

// Public routes — no authentication required.
router.use(healthRouter);
router.use(authRouter);

// Everything below requires a valid session.
router.use(requireAuth);
router.use(cardsRouter);
router.use(billsRouter);
router.use(dashboardRouter);

export default router;
