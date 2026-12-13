import pool from "../db/connection.js";

export async function listSleep(userId, days) {
  const result = await pool.query(
    `SELECT id, sleep_date, hours, quality, created_at FROM sleep_logs
     WHERE user_id = $1 AND ($2::int IS NULL OR sleep_date > CURRENT_DATE - $2::int)
     ORDER BY sleep_date DESC`,
    [userId, days || null]
  );
  return result.rows;
}

export async function createSleep(userId, { sleep_date, hours, quality }) {
  const result = await pool.query(
    `INSERT INTO sleep_logs (user_id, sleep_date, hours, quality) VALUES ($1, $2, $3, $4)
     RETURNING id, sleep_date, hours, quality, created_at`,
    [userId, sleep_date, hours, quality]
  );
  return result.rows[0];
}

export async function updateSleep(userId, id, { sleep_date, hours, quality }) {
  const result = await pool.query(
    `UPDATE sleep_logs SET sleep_date = $3, hours = $4, quality = $5
     WHERE id = $1 AND user_id = $2
     RETURNING id, sleep_date, hours, quality, created_at`,
    [id, userId, sleep_date, hours, quality]
  );
  return result.rows[0] || null;
}

export async function deleteSleep(userId, id) {
  const result = await pool.query("DELETE FROM sleep_logs WHERE id = $1 AND user_id = $2", [id, userId]);
  return result.rowCount > 0;
}
