import express from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  listWorkouts,
  getWorkout,
  createWorkout,
  updateWorkout,
  deleteWorkout,
  addExercise,
  updateExercise,
  deleteExercise,
} from "../models/workouts.js";
import { handle, isDate, isFutureDate, optionalNumber, cleanText } from "../helpers/validate.js";

function parseWorkout(body) {
  const workout = {
    workout_date: body.workout_date,
    notes: cleanText(body.notes),
    length: optionalNumber(body.length),
  };
  if (!isDate(workout.workout_date)) return { error: "Workout date is required." };
  if (isFutureDate(workout.workout_date)) return { error: "You can't log a workout in the future." };
  if (workout.length !== null && (!Number.isInteger(workout.length) || workout.length < 0)) return { error: "Length must be a whole number of minutes." };
  return { workout };
}

const INTENSITIES = ["light", "moderate", "hard"];

function parseExercise(body) {
  const kind = body.kind === "cardio" ? "cardio" : "strength";
  const name = cleanText(body.name);
  if (!name) return { error: "Exercise name is required." };

  if (kind === "cardio") {
    const duration = optionalNumber(body.duration_min);
    if (!Number.isInteger(duration) || duration <= 0 || duration > 1440) return { error: `Minutes for ${name} must be a whole number above 0.` };
    if (!INTENSITIES.includes(body.intensity)) return { error: `Pick an intensity for ${name}.` };
    return {
      exercise: { kind, name, sets: null, reps: null, weight: null, duration_min: duration, intensity: body.intensity },
    };
  }

  const exercise = {
    kind,
    name,
    sets: optionalNumber(body.sets),
    reps: optionalNumber(body.reps),
    weight: optionalNumber(body.weight),
    duration_min: null,
    intensity: null,
  };
  for (const field of ["sets", "reps"]) {
    if (exercise[field] !== null && (!Number.isInteger(exercise[field]) || exercise[field] < 0)) {
      return { error: `${field} must be a whole number.` };
    }
  }
  if (Number.isNaN(exercise.weight) || (exercise.weight !== null && exercise.weight < 0)) return { error: "Weight must be a positive number." };
  return { exercise };
}

export const workoutsRouter = express.Router();
workoutsRouter.use(requireAuth);

workoutsRouter.get("/", handle(async (req, res) => {
  res.json({ workouts: await listWorkouts(req.user.id) });
}));

workoutsRouter.post("/", handle(async (req, res) => {
  const { workout, error } = parseWorkout(req.body);
  if (error) return res.status(400).json({ error });
  const exercises = [];
  for (const raw of req.body.exercises || []) {
    const parsed = parseExercise(raw);
    if (parsed.error) return res.status(400).json({ error: parsed.error });
    exercises.push(parsed.exercise);
  }
  res.status(201).json({ workout: await createWorkout(req.user.id, { ...workout, exercises }) });
}));

workoutsRouter.get("/:id", handle(async (req, res) => {
  const workout = await getWorkout(req.user.id, Number(req.params.id));
  if (!workout) return res.status(404).json({ error: "Workout not found." });
  res.json({ workout });
}));

workoutsRouter.put("/:id", handle(async (req, res) => {
  const { workout, error } = parseWorkout(req.body);
  if (error) return res.status(400).json({ error });
  const updated = await updateWorkout(req.user.id, Number(req.params.id), workout);
  if (!updated) return res.status(404).json({ error: "Workout not found." });
  res.json({ workout: updated });
}));

workoutsRouter.delete("/:id", handle(async (req, res) => {
  const deleted = await deleteWorkout(req.user.id, Number(req.params.id));
  if (!deleted) return res.status(404).json({ error: "Workout not found." });
  res.json({ message: "Deleted." });
}));

workoutsRouter.post("/:id/exercises", handle(async (req, res) => {
  const { exercise, error } = parseExercise(req.body);
  if (error) return res.status(400).json({ error });
  const created = await addExercise(req.user.id, Number(req.params.id), exercise);
  if (!created) return res.status(404).json({ error: "Workout not found." });
  res.status(201).json({ exercise: created });
}));

export const exercisesRouter = express.Router();
exercisesRouter.use(requireAuth);

exercisesRouter.put("/:id", handle(async (req, res) => {
  const { exercise, error } = parseExercise(req.body);
  if (error) return res.status(400).json({ error });
  const updated = await updateExercise(req.user.id, Number(req.params.id), exercise);
  if (!updated) return res.status(404).json({ error: "Exercise not found." });
  res.json({ exercise: updated });
}));

exercisesRouter.delete("/:id", handle(async (req, res) => {
  const deleted = await deleteExercise(req.user.id, Number(req.params.id));
  if (!deleted) return res.status(404).json({ error: "Exercise not found." });
  res.json({ message: "Deleted." });
}));
