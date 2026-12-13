import pool from "../db/connection.js";

const COLUMNS = "weight_lbs, height_in, age, sex, activity, goal, updated_at";

export async function getProfile(userId) {
  const result = await pool.query(`SELECT ${COLUMNS} FROM nutrition_profiles WHERE user_id = $1`, [userId]);
  return result.rows[0] || null;
}

export async function saveProfile(userId, p) {
  const result = await pool.query(
    `INSERT INTO nutrition_profiles (user_id, weight_lbs, height_in, age, sex, activity, goal)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (user_id) DO UPDATE SET
       weight_lbs = EXCLUDED.weight_lbs, height_in = EXCLUDED.height_in, age = EXCLUDED.age,
       sex = EXCLUDED.sex, activity = EXCLUDED.activity, goal = EXCLUDED.goal, updated_at = NOW()
     RETURNING ${COLUMNS}`,
    [userId, p.weight_lbs, p.height_in, p.age, p.sex, p.activity, p.goal]
  );
  return result.rows[0];
}

export async function todayTotals(userId) {
  const result = await pool.query(
    `SELECT
       (SELECT COALESCE(SUM(calories), 0) FROM meal_logs WHERE user_id = $1 AND logged_on = CURRENT_DATE)::int AS calories,
       COALESCE(SUM(i.protein), 0) AS protein,
       COALESCE(SUM(i.carbs), 0) AS carbs,
       COALESCE(SUM(i.fat), 0) AS fat
     FROM meal_ingredients i
     JOIN meal_logs m ON m.id = i.meal_id
     WHERE m.user_id = $1 AND m.logged_on = CURRENT_DATE`,
    [userId]
  );
  return result.rows[0];
}
