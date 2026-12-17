import pool from "./db/connection.js";
import { DEMO_USERNAME, LIFTS, MEALS, SLEEP_HOURS, MOOD_NOTES, pick, moodFromSleep } from "./demoData.js";

const WINDOW_DAYS = 14;
const INTERVAL_MS = 1000 * 60 * 60 * 6;

function dateString(date) {
  return date.toLocaleDateString("en-CA");
}

function dayNumber(date) {
  return Math.floor(new Date(dateString(date)).getTime() / 86400000);
}

async function exists(sql, params) {
  const result = await pool.query(`SELECT EXISTS (${sql}) AS found`, params);
  return result.rows[0].found;
}

async function fillDay(userId, date, isToday) {
  const day = dateString(date);
  const n = dayNumber(date);
  const at = (hour) => `${day} ${String(hour).padStart(2, "0")}:00:00`;
  let added = 0;

  if ([1, 3, 5].includes(date.getDay()) && !(await exists("SELECT 1 FROM workouts WHERE user_id = $1 AND workout_date = $2", [userId, day]))) {
    const workout = await pool.query(
      "INSERT INTO workouts (user_id, workout_date, length, created_at) VALUES ($1, $2, $3, $4) RETURNING id",
      [userId, day, 50 + (n % 4) * 10, at(17)]
    );
    for (const [name, sets, reps, weight] of pick(LIFTS, Math.floor(n / 2))) {
      if (sets === "cardio") {
        await pool.query(
          "INSERT INTO workout_exercises (workout_id, kind, name, duration_min, intensity) VALUES ($1, 'cardio', $2, $3, $4)",
          [workout.rows[0].id, name, reps, weight]
        );
      } else {
        await pool.query(
          "INSERT INTO workout_exercises (workout_id, name, sets, reps, weight) VALUES ($1, $2, $3, $4, $5)",
          [workout.rows[0].id, name, sets, reps, weight + 25]
        );
      }
    }
    added++;
  }

  if (!(await exists("SELECT 1 FROM meal_logs WHERE user_id = $1 AND logged_on = $2", [userId, day]))) {
    const mealCount = isToday ? Math.min(3, Math.max(1, Math.floor(new Date().getHours() / 6))) : 3;
    for (let m = 0; m < mealCount; m++) {
      const [title, calories, protein, carbs, fat] = pick(MEALS, n * 3 + m);
      const meal = await pool.query(
        "INSERT INTO meal_logs (user_id, logged_on, title, calories, created_at) VALUES ($1, $2, $3, $4, $5) RETURNING id",
        [userId, day, title, calories, at(8 + m * 5)]
      );
      await pool.query(
        `INSERT INTO meal_ingredients (meal_id, name, amount, unit, calories, protein, carbs, fat)
         VALUES ($1, $2, 1, 'serving', $3, $4, $5, $6)`,
        [meal.rows[0].id, title, calories, protein, carbs, fat]
      );
    }
    added++;
  }

  const hours = pick(SLEEP_HOURS, n);
  const sleep = await pool.query(
    `INSERT INTO sleep_logs (user_id, sleep_date, hours, quality, created_at) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id, sleep_date) DO NOTHING`,
    [userId, day, hours, Math.max(1, Math.min(5, Math.round(hours - 3))), at(7)]
  );
  added += sleep.rowCount;

  if (!isToday) {
    const mood = await pool.query(
      `INSERT INTO mood_logs (user_id, logged_on, rating, note, created_at) VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id, logged_on) DO NOTHING`,
      [userId, day, moodFromSleep(hours, n), pick(MOOD_NOTES, n), at(21)]
    );
    added += mood.rowCount;
  }

  if (n % 3 === 0 && !(await exists("SELECT 1 FROM weight_logs WHERE user_id = $1 AND logged_on = $2", [userId, day]))) {
    const last = await pool.query(
      "SELECT weight FROM weight_logs WHERE user_id = $1 AND logged_on < $2 ORDER BY logged_on DESC LIMIT 1",
      [userId, day]
    );
    const previous = last.rows[0]?.weight ?? 178;
    const weight = Math.round((previous - 0.4 + (n % 5) * 0.2) * 10) / 10;
    await pool.query(
      "INSERT INTO weight_logs (user_id, logged_on, weight, created_at) VALUES ($1, $2, $3, $4)",
      [userId, day, weight, at(7)]
    );
    added++;
  }

  return added;
}

export async function topUpDemo() {
  const user = await pool.query("SELECT id FROM users WHERE username = $1", [DEMO_USERNAME]);
  if (!user.rows[0]) {
    return 0;
  }
  let added = 0;
  const today = new Date();
  for (let ago = WINDOW_DAYS - 1; ago >= 0; ago--) {
    const date = new Date(today);
    date.setDate(today.getDate() - ago);
    added += await fillDay(user.rows[0].id, date, ago === 0);
  }
  return added;
}

export function startDemoTopUp() {
  const run = () =>
    topUpDemo()
      .then((added) => {
        if (added > 0) console.log(`Demo account: added ${added} entries for missing days.`);
      })
      .catch((err) => console.error("Demo top-up failed:", err.message));
  run();
  setInterval(run, INTERVAL_MS).unref();
}
