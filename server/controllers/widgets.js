import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { getUserWidgets, updateUserWidget, reorderUserWidgets } from "../models/widgets.js";
import { handle } from "../helpers/validate.js";

const router = express.Router();
router.use(requireAuth);

router.get("/", handle(async (req, res) => {
  res.json({ widgets: await getUserWidgets(req.user.id) });
}));

router.put("/order", handle(async (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || ids.length > 50 || !ids.every(Number.isInteger) || new Set(ids).size !== ids.length) {
    return res.status(400).json({ error: "ids must be a list of widget ids." });
  }
  await reorderUserWidgets(req.user.id, ids);
  res.json({ widgets: await getUserWidgets(req.user.id) });
}));

router.put("/:id", handle(async (req, res) => {
  const { enabled, position } = req.body;
  if (enabled !== undefined && typeof enabled !== "boolean") {
    return res.status(400).json({ error: "enabled must be true or false." });
  }
  if (position !== undefined && !Number.isInteger(position)) {
    return res.status(400).json({ error: "position must be a whole number." });
  }
  const widget = await updateUserWidget(req.user.id, Number(req.params.id), {
    enabled: enabled ?? null,
    position: position ?? null,
  });
  if (!widget) {
    return res.status(404).json({ error: "Widget not found." });
  }
  res.json({ widget });
}));

export default router;
