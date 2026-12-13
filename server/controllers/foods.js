import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { searchFoods, getFood } from "../services/foods.js";
import { CatalogError } from "../services/catalog.js";

const router = express.Router();
router.use(requireAuth);

function sendError(res, err) {
  if (err instanceof CatalogError) {
    return res.status(err.status).json({ error: err.message });
  }
  console.error("Food lookup error:", err);
  res.status(500).json({ error: "Server error." });
}

router.get("/search", async (req, res) => {
  const query = String(req.query.q || "").trim();
  if (query.length < 2) {
    return res.json({ foods: [] });
  }
  try {
    res.json({ foods: await searchFoods(query.slice(0, 100)) });
  } catch (err) {
    sendError(res, err);
  }
});

router.get("/:fdcId", async (req, res) => {
  try {
    res.json({ food: await getFood(Number(req.params.fdcId)) });
  } catch (err) {
    sendError(res, err);
  }
});

export default router;
