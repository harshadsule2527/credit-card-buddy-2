import { Router, type IRouter } from "express";
import healthRouter from "./health";
import cardsRouter from "./cards";
import billsRouter from "./bills";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(cardsRouter);
router.use(billsRouter);
router.use(dashboardRouter);

export default router;
