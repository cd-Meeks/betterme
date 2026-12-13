import express from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  listMeals,
  getMeal,
  saveMealWithIngredients,
  dailyCalories,
  createMeal,
  deleteMeal,
  listWeights,
  createWeight,
  deleteWeight,
} from "../models/nutrition.js";
import { handle, isDate, isFutureDate, optionalNumber, cleanText } from "../helpers/validate.js";
import { getFood, nutritionFor } from "../services/foods.js";

const MAX_INGREDIENTS = 40;

function parseMeal(body) {
  const meal = {
    logged_on: body.logged_on,
    title: cleanText(body.title),
    calories: optionalNumber(body.calories),
  };
  if (!isDate(meal.logged_on)) return { error: "Date is required." };
  if (isFutureDate(meal.logged_on)) return { error: "You can't log a meal in the future." };
  if (!meal.title) return { error: "Meal name is required." };
  if (Array.isArray(body.ingredients)) {
    if (body.ingredients.length === 0) return { error: "Add at least one ingredient." };
    if (body.ingredients.length > MAX_INGREDIENTS) return { error: `A meal can have up to ${MAX_INGREDIENTS} ingredients.` };
    return { meal, rawIngredients: body.ingredients };
  }
  if (!Number.isInteger(meal.calories) || meal.calories < 0) return { error: "Calories must be a whole number." };
  return { meal };
}

function optionalMacro(value) {
  const number = optionalNumber(value);
  return number !== null && Number.isFinite(number) && number >= 0 ? Math.round(number * 10) / 10 : null;
}

async function resolveIngredient(raw) {
  const amount = optionalNumber(raw.amount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100000) {
    return { error: "Each ingredient needs an amount above 0." };
  }
  if (raw.fdc_id !== undefined && raw.fdc_id !== null) {
    const food = await getFood(Number(raw.fdc_id));
    const unit = food.portions.find((portion) => portion.label === raw.unit);
    if (!unit) return { error: `"${raw.unit}" isn't a unit for ${food.name}.` };
    const grams = Math.round(amount * unit.grams * 10) / 10;
    return {
      ingredient: {
        fdc_id: food.fdc_id,
        name: food.brand ? `${food.name} (${food.brand})`.slice(0, 255) : food.name.slice(0, 255),
        amount,
        unit: unit.label,
        grams,
        ...nutritionFor(food.per_100g, grams),
      },
    };
  }
  const name = cleanText(raw.name);
  const calories = optionalNumber(raw.calories);
  if (!name) return { error: "Custom ingredients need a name." };
  if (!Number.isInteger(calories) || calories < 0) return { error: `Calories for ${name} must be a whole number.` };
  return {
    ingredient: {
      fdc_id: null,
      name: name.slice(0, 255),
      amount,
      unit: (cleanText(raw.unit) || "serving").slice(0, 120),
      grams: null,
      calories,
      protein: optionalMacro(raw.protein),
      carbs: optionalMacro(raw.carbs),
      fat: optionalMacro(raw.fat),
    },
  };
}

async function saveMeal(req, res, id) {
  const { meal, rawIngredients, error } = parseMeal(req.body);
  if (error) return res.status(400).json({ error });

  if (!rawIngredients) {
    if (id) {
      const updated = await saveMealWithIngredients(req.user.id, id, meal, []);
      if (!updated) return res.status(404).json({ error: "Meal not found." });
      return res.json({ meal: updated });
    }
    return res.status(201).json({ meal: await createMeal(req.user.id, meal) });
  }

  const ingredients = [];
  for (const raw of rawIngredients) {
    const resolved = await resolveIngredient(raw || {});
    if (resolved.error) return res.status(400).json({ error: resolved.error });
    ingredients.push(resolved.ingredient);
  }
  meal.calories = ingredients.reduce((sum, item) => sum + item.calories, 0);

  const saved = await saveMealWithIngredients(req.user.id, id, meal, ingredients);
  if (!saved) return res.status(404).json({ error: "Meal not found." });
  res.status(id ? 200 : 201).json({ meal: saved });
}

export const mealsRouter = express.Router();
mealsRouter.use(requireAuth);

mealsRouter.get("/", handle(async (req, res) => {
  const date = isDate(req.query.date) ? req.query.date : null;
  const days = Math.min(Math.max(Number(req.query.days) || 14, 1), 90);
  res.json({
    meals: await listMeals(req.user.id, date, days),
    daily: await dailyCalories(req.user.id, days),
  });
}));

mealsRouter.get("/:id", handle(async (req, res) => {
  const meal = await getMeal(req.user.id, Number(req.params.id));
  if (!meal) return res.status(404).json({ error: "Meal not found." });
  res.json({ meal });
}));

mealsRouter.post("/", handle((req, res) => saveMeal(req, res, null)));

mealsRouter.put("/:id", handle((req, res) => saveMeal(req, res, Number(req.params.id))));

mealsRouter.delete("/:id", handle(async (req, res) => {
  const deleted = await deleteMeal(req.user.id, Number(req.params.id));
  if (!deleted) return res.status(404).json({ error: "Meal not found." });
  res.json({ message: "Deleted." });
}));

export const weightsRouter = express.Router();
weightsRouter.use(requireAuth);

weightsRouter.get("/", handle(async (req, res) => {
  const days = Number(req.query.days) > 0 ? Number(req.query.days) : null;
  res.json({ weights: await listWeights(req.user.id, days) });
}));

weightsRouter.post("/", handle(async (req, res) => {
  const weight = optionalNumber(req.body.weight);
  if (!isDate(req.body.logged_on)) return res.status(400).json({ error: "Date is required." });
  if (isFutureDate(req.body.logged_on)) return res.status(400).json({ error: "You can't log a weigh-in in the future." });
  if (!Number.isFinite(weight) || weight <= 0 || weight >= 10000) return res.status(400).json({ error: "Weight must be a positive number." });
  res.status(201).json({ weight: await createWeight(req.user.id, { logged_on: req.body.logged_on, weight }) });
}));

weightsRouter.delete("/:id", handle(async (req, res) => {
  const deleted = await deleteWeight(req.user.id, Number(req.params.id));
  if (!deleted) return res.status(404).json({ error: "Weigh-in not found." });
  res.json({ message: "Deleted." });
}));
