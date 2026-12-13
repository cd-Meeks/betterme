import pool from "../db/connection.js";

export async function listMoods(userId, days) {
  const result = await pool.query(
    `SELECT id, logged_on, rating, note, created_at FROM mood_logs
     WHERE user_id = $1 AND ($2::int IS NULL OR logged_on > CURRENT_DATE - $2::int)
     ORDER BY logged_on DESC`,
    [userId, days || null]
  );
  return result.rows;
}

export async function createMood(userId, { logged_on, rating, note }) {
  const result = await pool.query(
    `INSERT INTO mood_logs (user_id, logged_on, rating, note) VALUES ($1, $2, $3, $4)
     RETURNING id, logged_on, rating, note, created_at`,
    [userId, logged_on, rating, note]
  );
  return result.rows[0];
}

export async function updateMood(userId, id, { logged_on, rating, note }) {
  const result = await pool.query(
    `UPDATE mood_logs SET logged_on = $3, rating = $4, note = $5
     WHERE id = $1 AND user_id = $2
     RETURNING id, logged_on, rating, note, created_at`,
    [id, userId, logged_on, rating, note]
  );
  return result.rows[0] || null;
}

export async function deleteMood(userId, id) {
  const result = await pool.query("DELETE FROM mood_logs WHERE id = $1 AND user_id = $2", [id, userId]);
  return result.rowCount > 0;
}
