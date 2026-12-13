import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { search, details, CatalogError } from "../services/catalog.js";

const router = express.Router();
router.use(requireAuth);

function sendError(res, err) {
  if (err instanceof CatalogError) {
    return res.status(err.status).json({ error: err.message });
  }
  console.error("Catalog error:", err);
  res.status(500).json({ error: "Server error." });
}

router.get("/search", async (req, res) => {
  const query = String(req.query.q || "").trim();
  if (query.length < 2) {
    return res.json({ results: [] });
  }
  try {
    res.json({ results: await search(req.query.type, query.slice(0, 100)) });
  } catch (err) {
    sendError(res, err);
  }
});

router.get("/:source/:id", async (req, res) => {
  try {
    res.json({ item: await details(req.params.source, req.params.id) });
  } catch (err) {
    sendError(res, err);
  }
});

export default router;
