import { Router } from "express";
import { getDashboardStats } from "../lib/incidentStore";

const router = Router();

router.get("/dashboard/stats", (_req, res) => {
  res.json(getDashboardStats());
});

export default router;
