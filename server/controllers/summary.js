import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { activityFeed, balanceStats, weeklyStats } from "../models/summary.js";
import { buildInsights } from "../helpers/insights.js";
import { handle } from "../helpers/validate.js";

const router = express.Router();
router.use(requireAuth);

export async function getBalance(userId) {
  const stats = await balanceStats(userId);
  return { stats, insights: buildInsights(stats) };
}

router.get("/activity", handle(async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 15, 1), 50);
  res.json({ activity: await activityFeed(req.user.id, limit) });
}));

router.get("/balance", handle(async (req, res) => {
  res.json(await getBalance(req.user.id));
}));

router.get("/weekly", handle(async (req, res) => {
  res.json({ weekly: await weeklyStats(req.user.id) });
}));

export default router;
