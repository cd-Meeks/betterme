export function isDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

export function todayString() {
  return new Date().toLocaleDateString("en-CA");
}

export function isFutureDate(value) {
  return value > todayString();
}

export function optionalNumber(value) {
  if (value === undefined || value === null || value === "") {
    return null;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : NaN;
}

export function isHalfStar(value) {
  return Number.isFinite(value) && value >= 0.5 && value <= 5 && Number.isInteger(value * 2);
}

export function cleanText(value) {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

export function handle(fn) {
  return async (req, res) => {
    try {
      await fn(req, res);
    } catch (err) {
      if (err.isPublic) {
        return res.status(err.status).json({ error: err.message });
      }
      console.error(err);
      if (err.code === "23505") {
        return res.status(409).json({ error: "You already have an entry for that date." });
      }
      if (err.code === "23514" || err.code === "22P02" || err.code === "22003") {
        return res.status(400).json({ error: "One of those values isn't allowed." });
      }
      res.status(500).json({ error: "Server error." });
    }
  };
}
