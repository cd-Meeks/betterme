import pool from "../db/connection.js";

const COLUMNS =
  "id, type, title, status, rating, notes, completion_date, time_spent, external_source, external_id, cover_url, release_year, creator, genres, created_at";

export async function listMedia(userId, type) {
  const result = await pool.query(
    `SELECT ${COLUMNS} FROM media_entries
     WHERE user_id = $1 AND ($2::text IS NULL OR type = $2)
     ORDER BY COALESCE(completion_date, created_at::date) DESC, created_at DESC`,
    [userId, type || null]
  );
  return result.rows;
}

export async function recentMedia(userId, limit) {
  const result = await pool.query(
    `SELECT ${COLUMNS} FROM media_entries WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2`,
    [userId, limit]
  );
  return result.rows;
}

export async function createMedia(userId, entry) {
  const result = await pool.query(
    `INSERT INTO media_entries (user_id, type, title, status, rating, notes, completion_date, time_spent,
       external_source, external_id, cover_url, release_year, creator, genres)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
     RETURNING ${COLUMNS}`,
    [userId, entry.type, entry.title, entry.status, entry.rating, entry.notes, entry.completion_date, entry.time_spent,
     entry.external_source, entry.external_id, entry.cover_url, entry.release_year, entry.creator, entry.genres]
  );
  return result.rows[0];
}

export async function updateMedia(userId, id, entry) {
  const result = await pool.query(
    `UPDATE media_entries
     SET type = $3, title = $4, status = $5, rating = $6, notes = $7, completion_date = $8, time_spent = $9,
         external_source = $10, external_id = $11, cover_url = $12, release_year = $13, creator = $14, genres = $15
     WHERE id = $1 AND user_id = $2
     RETURNING ${COLUMNS}`,
    [id, userId, entry.type, entry.title, entry.status, entry.rating, entry.notes, entry.completion_date, entry.time_spent,
     entry.external_source, entry.external_id, entry.cover_url, entry.release_year, entry.creator, entry.genres]
  );
  return result.rows[0] || null;
}

export async function deleteMedia(userId, id) {
  const result = await pool.query("DELETE FROM media_entries WHERE id = $1 AND user_id = $2", [id, userId]);
  return result.rowCount > 0;
}
