import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { listSleep, createSleep, updateSleep, deleteSleep } from "../models/sleep.js";
import { handle, isDate, isFutureDate, optionalNumber } from "../helpers/validate.js";

const router = express.Router();
router.use(requireAuth);

function parseSleep(body) {
  const sleep = {
    sleep_date: body.sleep_date,
    hours: optionalNumber(body.hours),
    quality: optionalNumber(body.quality),
  };
  if (!isDate(sleep.sleep_date)) return { error: "Date is required." };
  if (isFutureDate(sleep.sleep_date)) return { error: "You can't log sleep in the future." };
  if (!Number.isFinite(sleep.hours) || sleep.hours < 0 || sleep.hours > 24) return { error: "Hours must be between 0 and 24." };
  if (!Number.isInteger(sleep.quality) || sleep.quality < 1 || sleep.quality > 5) return { error: "Quality must be 1 to 5." };
  return { sleep };
}

router.get("/", handle(async (req, res) => {
  const days = Number(req.query.days) > 0 ? Number(req.query.days) : null;
  res.json({ sleep: await listSleep(req.user.id, days) });
}));

router.post("/", handle(async (req, res) => {
  const { sleep, error } = parseSleep(req.body);
  if (error) return res.status(400).json({ error });
  res.status(201).json({ sleep: await createSleep(req.user.id, sleep) });
}));

router.put("/:id", handle(async (req, res) => {
  const { sleep, error } = parseSleep(req.body);
  if (error) return res.status(400).json({ error });
  const updated = await updateSleep(req.user.id, Number(req.params.id), sleep);
  if (!updated) return res.status(404).json({ error: "Sleep entry not found." });
  res.json({ sleep: updated });
}));

router.delete("/:id", handle(async (req, res) => {
  const deleted = await deleteSleep(req.user.id, Number(req.params.id));
  if (!deleted) return res.status(404).json({ error: "Sleep entry not found." });
  res.json({ message: "Deleted." });
}));

export default router;
