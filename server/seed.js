import "dotenv/config";
import pool from "./db/connection.js";
import { createUser, findByUsername } from "./models/users.js";
import { ensureUserWidgets } from "./models/widgets.js";
import { search, details } from "./services/catalog.js";
import { LIFTS as lifts, MEALS as meals, SLEEP_HOURS as hours, MOOD_NOTES as notes, pick } from "./demoData.js";

const USERNAME = "demo";
const PASSWORD = "password123";

function daysAgo(n) {
  const date = new Date();
  date.setDate(date.getDate() - n);
  return date.toLocaleDateString("en-CA");
}

async function lookUp(type, title, year) {
  try {
    const results = await search(type, title);
    const match = results.find((r) => r.release_year === year) || results[0];
    if (!match) return null;
    return await details(match.source, match.external_id);
  } catch (err) {
    console.log(`  No catalog match for "${title}" (${err.message})`);
    return null;
  }
}


async function seed() {
  const existing = await findByUsername(USERNAME);
  if (existing) {
    await pool.query("DELETE FROM users WHERE id = $1", [existing.id]);
  }
  const user = await createUser(USERNAME, "demo@betterme.test", PASSWORD);
  const id = user.id;
  await ensureUserWidgets(id);

  const media = [
    ["book", "Project Hail Mary", 2021, "finished", 5, 30, 840],
    ["movie", "Dune: Part Two", 2024, "finished", 4.5, 26, 166],
    ["game", "Elden Ring", 2022, "in_progress", null, null, 1500],
    ["movie", "The Iron Giant", 1999, "finished", 4, 18, 87],
    ["movie", "Arrival", 2016, "finished", 4.5, 12, 116],
    ["game", "Hades", 2020, "finished", 5, 9, 1320],
    ["movie", "Interstellar", 2014, "finished", 5, 6, 169],
    ["book", "Atomic Habits", 2018, "in_progress", null, null, 240],
    ["movie", "Spider-Man: Across the Spider-Verse", 2023, "finished", 4.5, 2, 140],
  ];
  let covers = 0;
  for (const [i, [type, title, year, status, rating, ago, minutes]] of media.entries()) {
    const info = await lookUp(type, title, year);
    if (info?.cover_url) covers++;
    await pool.query(
      `INSERT INTO media_entries (user_id, type, title, status, rating, completion_date, time_spent, created_at,
         external_source, external_id, cover_url, release_year, creator, genres)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW() - ($8 || ' days')::interval, $9, $10, $11, $12, $13, $14)`,
      [
        id, type, info?.title || title, status, rating, ago === null ? null : daysAgo(ago), minutes, ago ?? 35 - i,
        info?.source ?? null, info?.external_id ?? null, info?.cover_url ?? null,
        info?.release_year ?? year, info?.creator?.slice(0, 255) ?? null, info?.genres?.slice(0, 255) ?? null,
      ]
    );
  }
  console.log(`Found covers for ${covers} of ${media.length} demo media entries.`);

  let workoutCount = 0;
  for (let ago = 34; ago >= 0; ago--) {
    const day = new Date();
    day.setDate(day.getDate() - ago);
    const weekday = day.getDay();
    if (![1, 3, 5].includes(weekday) || (ago > 14 && ago % 7 === 5)) continue;
    const result = await pool.query(
      `INSERT INTO workouts (user_id, workout_date, length, notes, created_at)
       VALUES ($1, $2, $3, $4, NOW() - ($5 || ' days')::interval) RETURNING id`,
      [id, daysAgo(ago), 50 + (ago % 4) * 10, ago % 5 === 0 ? "Felt strong today" : null, ago]
    );
    for (const [name, sets, reps, weight] of pick(lifts, workoutCount)) {
      if (sets === "cardio") {
        await pool.query(
          "INSERT INTO workout_exercises (workout_id, kind, name, duration_min, intensity) VALUES ($1, 'cardio', $2, $3, $4)",
          [result.rows[0].id, name, reps, weight]
        );
        continue;
      }
      await pool.query(
        "INSERT INTO workout_exercises (workout_id, name, sets, reps, weight) VALUES ($1, $2, $3, $4, $5)",
        [result.rows[0].id, name, sets, reps, weight + Math.floor((34 - ago) / 7) * 5]
      );
    }
    workoutCount++;
  }

  for (let ago = 20; ago >= 0; ago--) {
    if (ago % 6 === 4) continue;
    for (let m = 0; m < 3; m++) {
      const [title, calories, protein, carbs, fat] = pick(meals, ago * 3 + m);
      const meal = await pool.query(
        `INSERT INTO meal_logs (user_id, logged_on, title, calories, created_at)
         VALUES ($1, $2, $3, $4, NOW() - ($5 || ' days')::interval - ($6 || ' hours')::interval) RETURNING id`,
        [id, daysAgo(ago), title, calories, ago, (2 - m) * 4]
      );
      if (ago <= 7) {
        await pool.query(
          `INSERT INTO meal_ingredients (meal_id, name, amount, unit, calories, protein, carbs, fat)
           VALUES ($1, $2, 1, 'serving', $3, $4, $5, $6)`,
          [meal.rows[0].id, title, calories, protein, carbs, fat]
        );
      }
    }
  }

  for (let ago = 42; ago >= 0; ago -= 3) {
    const weight = 182 - (42 - ago) * 0.12 + ((ago * 7) % 5) * 0.3;
    await pool.query(
      `INSERT INTO weight_logs (user_id, logged_on, weight, created_at) VALUES ($1, $2, $3, NOW() - ($4 || ' days')::interval)`,
      [id, daysAgo(ago), weight.toFixed(1), ago]
    );
  }

  for (let ago = 20; ago >= 0; ago--) {
    const h = pick(hours, ago);
    await pool.query(
      `INSERT INTO sleep_logs (user_id, sleep_date, hours, quality, created_at) VALUES ($1, $2, $3, $4, NOW() - ($5 || ' days')::interval)`,
      [id, daysAgo(ago), h, Math.max(1, Math.min(5, Math.round(h - 3))), ago]
    );
  }

  for (let ago = 20; ago >= 1; ago--) {
    const rating = Math.max(1, Math.min(5, Math.round((pick(hours, ago) - 4) * 2) / 2 + (ago % 3 === 0 ? 0.5 : 0)));
    await pool.query(
      `INSERT INTO mood_logs (user_id, logged_on, rating, note, created_at) VALUES ($1, $2, $3, $4, NOW() - ($5 || ' days')::interval)`,
      [id, daysAgo(ago), rating, pick(notes, ago), ago]
    );
  }

  await pool.query(
    `INSERT INTO nutrition_profiles (user_id, weight_lbs, height_in, age, sex, activity, goal)
     VALUES ($1, 177, 70, 21, 'male', 'moderate', 'maintain')`,
    [id]
  );

  console.log(`Seeded demo account. Log in with username "${USERNAME}" and password "${PASSWORD}".`);
}

seed()
  .catch((err) => {
    console.error("Seeding failed:", err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
