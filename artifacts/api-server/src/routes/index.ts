import { Router, type IRouter } from "express";
import healthRouter from "./health";
import incidentsRouter from "./incidents";
import eventsRouter from "./events";
import metaRouter from "./meta";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(incidentsRouter);
router.use(eventsRouter);
router.use(metaRouter);
router.use(dashboardRouter);

export default router;
