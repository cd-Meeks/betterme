import pool from "../db/connection.js";

export async function ensureUserWidgets(userId) {
  await pool.query(
    `INSERT INTO user_widgets (user_id, widget_id, enabled, position)
     SELECT $1, w.id, TRUE, w.default_position FROM widgets w
     ON CONFLICT (user_id, widget_id) DO NOTHING`,
    [userId]
  );
}

export async function getUserWidgets(userId) {
  await ensureUserWidgets(userId);
  const result = await pool.query(
    `SELECT w.id, w.key, w.name, w.description, uw.enabled, uw.position
     FROM user_widgets uw
     JOIN widgets w ON w.id = uw.widget_id
     WHERE uw.user_id = $1
     ORDER BY uw.position, w.id`,
    [userId]
  );
  return result.rows;
}

export async function reorderUserWidgets(userId, ids) {
  await ensureUserWidgets(userId);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const [index, widgetId] of ids.entries()) {
      await client.query(
        "UPDATE user_widgets SET position = $3 WHERE user_id = $1 AND widget_id = $2",
        [userId, widgetId, index + 1]
      );
    }
    await client.query(
      `UPDATE user_widgets SET position = position + $2
       WHERE user_id = $1 AND NOT (widget_id = ANY($3::int[]))`,
      [userId, ids.length, ids]
    );
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function updateUserWidget(userId, widgetId, { enabled, position }) {
  await ensureUserWidgets(userId);
  const result = await pool.query(
    `UPDATE user_widgets
     SET enabled = COALESCE($3, enabled), position = COALESCE($4, position)
     WHERE user_id = $1 AND widget_id = $2
     RETURNING widget_id AS id, enabled, position`,
    [userId, widgetId, enabled, position]
  );
  return result.rows[0] || null;
}
