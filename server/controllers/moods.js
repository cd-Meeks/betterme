import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { listMoods, createMood, updateMood, deleteMood } from "../models/moods.js";
import { handle, isDate, isFutureDate, isHalfStar, optionalNumber, cleanText } from "../helpers/validate.js";

const router = express.Router();
router.use(requireAuth);

function parseMood(body) {
  const mood = {
    logged_on: body.logged_on,
    rating: optionalNumber(body.rating),
    note: cleanText(body.note),
  };
  if (!isDate(mood.logged_on)) return { error: "Date is required." };
  if (isFutureDate(mood.logged_on)) return { error: "You can't log a mood in the future." };
  if (!isHalfStar(mood.rating)) return { error: "Rating must be 0.5 to 5 stars in half steps." };
  return { mood };
}

router.get("/", handle(async (req, res) => {
  const days = Number(req.query.days) > 0 ? Number(req.query.days) : null;
  res.json({ moods: await listMoods(req.user.id, days) });
}));

router.post("/", handle(async (req, res) => {
  const { mood, error } = parseMood(req.body);
  if (error) return res.status(400).json({ error });
  res.status(201).json({ mood: await createMood(req.user.id, mood) });
}));

router.put("/:id", handle(async (req, res) => {
  const { mood, error } = parseMood(req.body);
  if (error) return res.status(400).json({ error });
  const updated = await updateMood(req.user.id, Number(req.params.id), mood);
  if (!updated) return res.status(404).json({ error: "Mood entry not found." });
  res.json({ mood: updated });
}));

router.delete("/:id", handle(async (req, res) => {
  const deleted = await deleteMood(req.user.id, Number(req.params.id));
  if (!deleted) return res.status(404).json({ error: "Mood entry not found." });
  res.json({ message: "Deleted." });
}));

export default router;
