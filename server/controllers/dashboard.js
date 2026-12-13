import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { getUserWidgets } from "../models/widgets.js";
import { recentMedia } from "../models/media.js";
import { dailyCalories, listWeights } from "../models/nutrition.js";
import { listSleep } from "../models/sleep.js";
import { listMoods } from "../models/moods.js";
import { activityByKind, weeklyStats, fitnessSummary, moodFactors, hasLoggedAnything } from "../models/summary.js";
import { buildMoodInsight } from "../helpers/moodInsight.js";
import { getBalance } from "./summary.js";
import { nutritionSummary } from "./nutritionProfile.js";
import { handle } from "../helpers/validate.js";

const router = express.Router();
router.use(requireAuth);

const loaders = {
  media: async (userId) => ({ recent: await recentMedia(userId, 5) }),
  fitness: (userId) => fitnessSummary(userId),
  nutrition: async (userId) => {
    const daily = await dailyCalories(userId, 7);
    const weights = await listWeights(userId, 90);
    const { targets, today } = await nutritionSummary(userId);
    return {
      daily,
      today: today.calories,
      today_macros: today,
      targets,
      weights,
      latest_weight: weights[weights.length - 1] || null,
    };
  },
  sleep: async (userId) => ({ nights: await listSleep(userId, 7) }),
  mood: async (userId) => ({
    days: await listMoods(userId, 14),
    insight: buildMoodInsight(await moodFactors(userId)),
  }),
  activity: async (userId) => ({ items: await activityByKind(userId, 5) }),
  balance: (userId) => getBalance(userId),
  weekly: async (userId) => ({ rows: await weeklyStats(userId) }),
};

router.get("/", handle(async (req, res) => {
  const widgets = await getUserWidgets(req.user.id);
  const enabled = widgets.filter((widget) => widget.enabled);
  const results = await Promise.all(enabled.map((widget) => loaders[widget.key](req.user.id)));
  const data = {};
  enabled.forEach((widget, i) => {
    data[widget.key] = results[i];
  });
  res.json({ widgets: enabled, data, new_user: !(await hasLoggedAnything(req.user.id)) });
}));

export default router;
