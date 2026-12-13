import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { getProfile, saveProfile, todayTotals } from "../models/nutritionProfile.js";
import { calculateTargets, ACTIVITY_FACTORS } from "../helpers/targets.js";
import { handle, optionalNumber } from "../helpers/validate.js";

const router = express.Router();
router.use(requireAuth);

export async function nutritionSummary(userId) {
  const profile = await getProfile(userId);
  return {
    profile,
    targets: profile ? calculateTargets(profile) : null,
    today: await todayTotals(userId),
  };
}

function parseProfile(body) {
  const profile = {
    weight_lbs: optionalNumber(body.weight_lbs),
    height_in: optionalNumber(body.height_in),
    age: optionalNumber(body.age),
    sex: body.sex,
    activity: body.activity,
    goal: body.goal,
  };
  if (!Number.isFinite(profile.weight_lbs) || profile.weight_lbs < 50 || profile.weight_lbs > 1000) return { error: "Weight must be between 50 and 1000 lbs." };
  if (!Number.isFinite(profile.height_in) || profile.height_in < 36 || profile.height_in > 96) return { error: "Height must be between 3 and 8 feet." };
  if (!Number.isInteger(profile.age) || profile.age < 13 || profile.age > 100) return { error: "Age must be a whole number from 13 to 100." };
  if (!["male", "female"].includes(profile.sex)) return { error: "Pick the formula to use (male or female)." };
  if (!(profile.activity in ACTIVITY_FACTORS)) return { error: "Pick an activity level." };
  if (!["cut", "maintain", "bulk"].includes(profile.goal)) return { error: "Pick a goal." };
  profile.weight_lbs = Math.round(profile.weight_lbs * 10) / 10;
  profile.height_in = Math.round(profile.height_in * 10) / 10;
  return { profile };
}

router.get("/", handle(async (req, res) => {
  res.json(await nutritionSummary(req.user.id));
}));

router.put("/", handle(async (req, res) => {
  const { profile, error } = parseProfile(req.body);
  if (error) return res.status(400).json({ error });
  await saveProfile(req.user.id, profile);
  res.json(await nutritionSummary(req.user.id));
}));

export default router;
