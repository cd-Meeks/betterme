import pool from "../db/connection.js";

export async function listMeals(userId, date, days) {
  const result = await pool.query(
    `SELECT m.id, m.logged_on, m.title, m.calories, m.created_at,
            COUNT(i.id)::int AS ingredient_count,
            SUM(i.protein) AS protein, SUM(i.carbs) AS carbs, SUM(i.fat) AS fat
     FROM meal_logs m
     LEFT JOIN meal_ingredients i ON i.meal_id = m.id
     WHERE m.user_id = $1 AND ($2::date IS NULL OR m.logged_on = $2) AND m.logged_on > CURRENT_DATE - $3::int
     GROUP BY m.id
     ORDER BY m.logged_on DESC, m.created_at DESC`,
    [userId, date || null, days]
  );
  return result.rows;
}

export async function getMeal(userId, id) {
  const meal = await pool.query(
    "SELECT id, logged_on, title, calories, created_at FROM meal_logs WHERE id = $1 AND user_id = $2",
    [id, userId]
  );
  if (!meal.rows[0]) {
    return null;
  }
  const ingredients = await pool.query(
    `SELECT id, fdc_id, name, amount, unit, grams, calories, protein, carbs, fat
     FROM meal_ingredients WHERE meal_id = $1 ORDER BY position, id`,
    [id]
  );
  return { ...meal.rows[0], ingredients: ingredients.rows };
}

async function insertIngredients(client, mealId, ingredients) {
  for (const [position, item] of ingredients.entries()) {
    await client.query(
      `INSERT INTO meal_ingredients (meal_id, position, fdc_id, name, amount, unit, grams, calories, protein, carbs, fat)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [mealId, position, item.fdc_id, item.name, item.amount, item.unit, item.grams, item.calories, item.protein, item.carbs, item.fat]
    );
  }
}

export async function saveMealWithIngredients(userId, id, { logged_on, title, calories }, ingredients) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    let mealId = id;
    if (id) {
      const updated = await client.query(
        "UPDATE meal_logs SET logged_on = $3, title = $4, calories = $5 WHERE id = $1 AND user_id = $2 RETURNING id",
        [id, userId, logged_on, title, calories]
      );
      if (!updated.rows[0]) {
        await client.query("ROLLBACK");
        return null;
      }
      await client.query("DELETE FROM meal_ingredients WHERE meal_id = $1", [id]);
    } else {
      const created = await client.query(
        "INSERT INTO meal_logs (user_id, logged_on, title, calories) VALUES ($1, $2, $3, $4) RETURNING id",
        [userId, logged_on, title, calories]
      );
      mealId = created.rows[0].id;
    }
    await insertIngredients(client, mealId, ingredients);
    await client.query("COMMIT");
    return getMeal(userId, mealId);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function dailyCalories(userId, days) {
  const result = await pool.query(
    `SELECT d::date AS date, COALESCE(SUM(m.calories), 0)::int AS calories
     FROM generate_series(CURRENT_DATE - ($2::int - 1), CURRENT_DATE, '1 day') d
     LEFT JOIN meal_logs m ON m.logged_on = d::date AND m.user_id = $1
     GROUP BY d ORDER BY d`,
    [userId, days]
  );
  return result.rows;
}

export async function createMeal(userId, { logged_on, title, calories }) {
  const result = await pool.query(
    `INSERT INTO meal_logs (user_id, logged_on, title, calories) VALUES ($1, $2, $3, $4)
     RETURNING id, logged_on, title, calories, created_at`,
    [userId, logged_on, title, calories]
  );
  return result.rows[0];
}

export async function deleteMeal(userId, id) {
  const result = await pool.query("DELETE FROM meal_logs WHERE id = $1 AND user_id = $2", [id, userId]);
  return result.rowCount > 0;
}

export async function listWeights(userId, days) {
  const result = await pool.query(
    `SELECT id, logged_on, weight, created_at FROM weight_logs
     WHERE user_id = $1 AND ($2::int IS NULL OR logged_on > CURRENT_DATE - $2::int)
     ORDER BY logged_on, created_at`,
    [userId, days || null]
  );
  return result.rows;
}

export async function createWeight(userId, { logged_on, weight }) {
  const result = await pool.query(
    `INSERT INTO weight_logs (user_id, logged_on, weight) VALUES ($1, $2, $3)
     RETURNING id, logged_on, weight, created_at`,
    [userId, logged_on, weight]
  );
  return result.rows[0];
}

export async function deleteWeight(userId, id) {
  const result = await pool.query("DELETE FROM weight_logs WHERE id = $1 AND user_id = $2", [id, userId]);
  return result.rowCount > 0;
}
