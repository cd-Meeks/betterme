import { CatalogError } from "./catalog.js";

const TIMEOUT_MS = 8000;
const CACHE_MS = 1000 * 60 * 60;
const cache = new Map();
const BASE = "https://api.nal.usda.gov/fdc/v1";

export const BASE_UNITS = [
  { label: "g", grams: 1 },
  { label: "oz", grams: 28.35 },
];

async function usda(path, params = {}) {
  const url = new URL(`${BASE}${path}`);
  url.searchParams.set("api_key", process.env.USDA_API_KEY || "DEMO_KEY");
  for (const [name, value] of Object.entries(params)) {
    url.searchParams.set(name, value);
  }
  const cacheKey = url.toString();
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < CACHE_MS) {
    return hit.data;
  }
  let res;
  try {
    res = await fetch(cacheKey, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch {
    throw new CatalogError("Couldn't reach the USDA food database. Try again in a bit.");
  }
  if (res.status === 429) {
    throw new CatalogError(
      process.env.USDA_API_KEY
        ? "Too many food lookups this hour. Try again later."
        : "The shared USDA demo key is out of requests. Add USDA_API_KEY to your .env file.",
      503
    );
  }
  if (res.status === 401 || res.status === 403) {
    throw new CatalogError("The USDA API key was rejected. Check USDA_API_KEY in your .env file.", 503);
  }
  if (res.status === 404) {
    throw new CatalogError("That food wasn't found.", 404);
  }
  if (!res.ok) {
    throw new CatalogError(`The USDA food database returned an error (${res.status}).`);
  }
  const data = await res.json();
  cache.set(cacheKey, { at: Date.now(), data });
  if (cache.size > 1000) {
    cache.delete(cache.keys().next().value);
  }
  return data;
}

function round(value, places = 1) {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

export function nutrientsPer100g(foodNutrients) {
  const values = {};
  for (const entry of foodNutrients || []) {
    const id = entry.nutrient?.id ?? entry.nutrientId;
    const amount = entry.amount ?? entry.value;
    if (id !== undefined && typeof amount === "number") {
      values[id] = amount;
    }
  }
  let calories = values[1008] ?? values[2047] ?? values[2048];
  if (calories === undefined && values[1062] !== undefined) {
    calories = values[1062] / 4.184;
  }
  return {
    calories: calories === undefined ? null : round(calories),
    protein: values[1003] ?? null,
    carbs: values[1005] ?? null,
    fat: values[1004] ?? null,
  };
}

function titleCase(text) {
  if (!text || text !== text.toUpperCase()) {
    return text;
  }
  return text.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function portionsFor(food) {
  const portions = [];
  for (const portion of food.foodPortions || []) {
    if (!portion.gramWeight) continue;
    const count = portion.amount || 1;
    const unitName = portion.measureUnit?.name;
    const parts = [];
    if (unitName && unitName !== "undetermined") parts.push(unitName);
    if (portion.modifier && !/^\d+$/.test(portion.modifier)) parts.push(portion.modifier);
    let label = parts.join(", ") || portion.portionDescription || "";
    label = label.replace(/^[\d.\/\s]+/, "").trim();
    if (!label || label.length > 80) continue;
    portions.push({ label, grams: round(portion.gramWeight / count, 2) });
  }
  if (food.servingSize && ["g", "grm", "ml", "mlt"].includes(String(food.servingSizeUnit).toLowerCase())) {
    const household = food.householdServingFullText?.trim();
    portions.push({
      label: household ? `serving (${household})` : "serving",
      grams: round(food.servingSize, 2),
    });
  }
  const seen = new Set(BASE_UNITS.map((unit) => unit.label));
  const unique = [];
  for (const portion of portions) {
    if (seen.has(portion.label)) continue;
    seen.add(portion.label);
    unique.push(portion);
  }
  return [...unique, ...BASE_UNITS];
}

function foodName(food) {
  const name = titleCase(food.description || "Unknown food");
  const brand = titleCase(food.brandName || food.brandOwner);
  return { name, brand: brand || null };
}

export async function searchFoods(query) {
  const data = await usda("/foods/search", {
    query,
    pageSize: "15",
    dataType: "Foundation,SR Legacy,Branded",
  });
  return (data.foods || [])
    .map((food) => ({
      fdc_id: food.fdcId,
      ...foodName(food),
      data_type: food.dataType,
      per_100g: nutrientsPer100g(food.foodNutrients),
    }))
    .filter((food) => food.per_100g.calories !== null)
    .slice(0, 10);
}

export async function getFood(fdcId) {
  if (!Number.isInteger(fdcId) || fdcId <= 0) {
    throw new CatalogError("That food wasn't found.", 404);
  }
  const food = await usda(`/food/${fdcId}`);
  const per100g = nutrientsPer100g(food.foodNutrients);
  if (per100g.calories === null) {
    throw new CatalogError("USDA doesn't list calories for that food. Try a different match.", 422);
  }
  return {
    fdc_id: food.fdcId,
    ...foodName(food),
    data_type: food.dataType,
    per_100g: per100g,
    portions: portionsFor(food),
  };
}

export function nutritionFor(per100g, grams) {
  const scale = grams / 100;
  const scaled = (value) => (value === null ? null : round(value * scale));
  return {
    calories: Math.round(per100g.calories * scale),
    protein: scaled(per100g.protein),
    carbs: scaled(per100g.carbs),
    fat: scaled(per100g.fat),
  };
}
