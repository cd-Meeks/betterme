import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { listMedia, createMedia, updateMedia, deleteMedia } from "../models/media.js";
import { handle, isDate, isFutureDate, isHalfStar, optionalNumber, cleanText } from "../helpers/validate.js";

const router = express.Router();
router.use(requireAuth);

const TYPES = ["book", "movie", "game"];
const STATUSES = ["in_progress", "finished"];
const SOURCES = ["tmdb", "rawg", "openlibrary"];
const COVER_HOSTS = ["image.tmdb.org", "media.rawg.io", "covers.openlibrary.org"];

function isAllowedCover(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && COVER_HOSTS.includes(parsed.hostname);
  } catch {
    return false;
  }
}

function parseEntry(body) {
  const entry = {
    type: body.type,
    title: cleanText(body.title),
    status: body.status || "in_progress",
    rating: optionalNumber(body.rating),
    notes: cleanText(body.notes),
    completion_date: body.completion_date || null,
    time_spent: optionalNumber(body.time_spent),
    external_source: SOURCES.includes(body.external_source) ? body.external_source : null,
    external_id: cleanText(body.external_id),
    cover_url: cleanText(body.cover_url),
    release_year: optionalNumber(body.release_year),
    creator: cleanText(body.creator),
    genres: cleanText(body.genres),
  };
  if (!TYPES.includes(entry.type)) return { error: "Type must be book, movie or game." };
  if (!entry.title) return { error: "Title is required." };
  if (!STATUSES.includes(entry.status)) return { error: "Status must be in progress or finished." };
  if (entry.rating !== null && !isHalfStar(entry.rating)) return { error: "Rating must be 0.5 to 5 stars in half steps." };
  if (entry.completion_date !== null && !isDate(entry.completion_date)) return { error: "Completion date is invalid." };
  if (entry.completion_date !== null && isFutureDate(entry.completion_date)) return { error: "Finished date can't be in the future." };
  if (entry.time_spent !== null && (!Number.isInteger(entry.time_spent) || entry.time_spent < 0)) return { error: "Time spent must be a whole number of minutes." };
  if (entry.release_year !== null && (!Number.isInteger(entry.release_year) || entry.release_year < 1000 || entry.release_year > 3000)) return { error: "Release year is invalid." };
  if (entry.cover_url !== null && !isAllowedCover(entry.cover_url)) return { error: "Cover image must come from TMDB, RAWG or Open Library." };
  if (!entry.external_source) entry.external_id = null;
  if (entry.creator) entry.creator = entry.creator.slice(0, 255);
  if (entry.genres) entry.genres = entry.genres.slice(0, 255);
  if (entry.status === "in_progress") entry.completion_date = null;
  return { entry };
}

router.get("/", handle(async (req, res) => {
  const type = TYPES.includes(req.query.type) ? req.query.type : null;
  res.json({ media: await listMedia(req.user.id, type) });
}));

router.post("/", handle(async (req, res) => {
  const { entry, error } = parseEntry(req.body);
  if (error) return res.status(400).json({ error });
  res.status(201).json({ media: await createMedia(req.user.id, entry) });
}));

router.put("/:id", handle(async (req, res) => {
  const { entry, error } = parseEntry(req.body);
  if (error) return res.status(400).json({ error });
  const media = await updateMedia(req.user.id, Number(req.params.id), entry);
  if (!media) return res.status(404).json({ error: "Entry not found." });
  res.json({ media });
}));

router.delete("/:id", handle(async (req, res) => {
  const deleted = await deleteMedia(req.user.id, Number(req.params.id));
  if (!deleted) return res.status(404).json({ error: "Entry not found." });
  res.json({ message: "Deleted." });
}));

export default router;
