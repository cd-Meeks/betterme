import pool from "../db/connection.js";

const FEED_SQL = `
       SELECT 'media' AS kind, id,
              CASE WHEN status = 'finished' THEN 'Finished ' ELSE 'Started ' END || type || ': ' || title AS label,
              COALESCE(completion_date, created_at::date) AS date, created_at
       FROM media_entries WHERE user_id = $1
       UNION ALL
       SELECT 'fitness', w.id,
              'Worked out' || COALESCE(' for ' || w.length || ' min', '') ||
              COALESCE(' (' || (SELECT STRING_AGG(e.name, ', ' ORDER BY e.id) FROM workout_exercises e WHERE e.workout_id = w.id) || ')', ''),
              w.workout_date, w.created_at
       FROM workouts w WHERE w.user_id = $1
       UNION ALL
       SELECT 'nutrition', id, 'Ate ' || title || ' (' || calories || ' cal)', logged_on, created_at
       FROM meal_logs WHERE user_id = $1
       UNION ALL
       SELECT 'weight', id, 'Weighed in at ' || weight::float || ' lbs', logged_on, created_at
       FROM weight_logs WHERE user_id = $1
       UNION ALL
       SELECT 'sleep', id, 'Slept ' || hours::float || ' hrs (quality ' || quality || '/5)', sleep_date, created_at
       FROM sleep_logs WHERE user_id = $1
       UNION ALL
       SELECT 'mood', id, 'Rated the day ' || rating::float || ' stars', logged_on, created_at
       FROM mood_logs WHERE user_id = $1`;

export async function activityFeed(userId, limit) {
  const result = await pool.query(
    `SELECT * FROM (${FEED_SQL}) feed
     ORDER BY date DESC, created_at DESC
     LIMIT $2`,
    [userId, limit]
  );
  return result.rows;
}

export async function activityByKind(userId, perKind) {
  const result = await pool.query(
    `SELECT kind, id, label, date, created_at FROM (
       SELECT feed.*, ROW_NUMBER() OVER (PARTITION BY kind ORDER BY date DESC, created_at DESC) AS rank
       FROM (${FEED_SQL}) feed
     ) ranked
     WHERE rank <= $2
     ORDER BY kind, date DESC, created_at DESC`,
    [userId, perKind]
  );
  return result.rows;
}

export async function balanceStats(userId) {
  const result = await pool.query(
    `WITH month_media AS (
       SELECT * FROM media_entries
       WHERE user_id = $1 AND COALESCE(completion_date, created_at::date) >= date_trunc('month', CURRENT_DATE)
     ),
     last_book AS (
       SELECT MAX(created_at) AS at FROM media_entries WHERE user_id = $1 AND type = 'book'
     )
     SELECT
       (SELECT COUNT(*) FROM month_media WHERE type = 'book')::int AS books,
       (SELECT COUNT(*) FROM month_media WHERE type = 'movie')::int AS movies,
       (SELECT COUNT(*) FROM month_media WHERE type = 'game')::int AS games,
       (SELECT COALESCE(SUM(time_spent), 0) FROM month_media WHERE type = 'game')::int AS game_minutes,
       (SELECT COUNT(*) FROM media_entries m, last_book
          WHERE m.user_id = $1 AND m.type = 'movie' AND (last_book.at IS NULL OR m.created_at > last_book.at))::int AS movies_since_last_book,
       (SELECT at IS NOT NULL FROM last_book) AS has_book,
       (SELECT COUNT(*) FROM workouts WHERE user_id = $1 AND workout_date >= date_trunc('month', CURRENT_DATE))::int AS workouts,
       (SELECT COUNT(*) FROM workouts WHERE user_id = $1
          AND workout_date >= date_trunc('month', CURRENT_DATE - INTERVAL '1 month')
          AND workout_date <= CURRENT_DATE - INTERVAL '1 month')::int AS workouts_last_month_same_point,
       (SELECT COALESCE(SUM(length), 0) FROM workouts WHERE user_id = $1 AND workout_date >= date_trunc('month', CURRENT_DATE))::int AS workout_minutes,
       (SELECT ROUND(AVG(day_total))::int FROM (
          SELECT SUM(calories) AS day_total FROM meal_logs
          WHERE user_id = $1 AND logged_on >= date_trunc('month', CURRENT_DATE) GROUP BY logged_on) t) AS avg_calories,
       (SELECT ROUND(AVG(hours), 1) FROM sleep_logs WHERE user_id = $1 AND sleep_date > CURRENT_DATE - 14) AS avg_sleep,
       (SELECT ROUND(AVG(rating), 1) FROM mood_logs WHERE user_id = $1 AND logged_on > CURRENT_DATE - 14) AS avg_mood`,
    [userId]
  );
  return result.rows[0];
}

export async function weeklyStats(userId) {
  const result = await pool.query(
    `SELECT
       (SELECT COUNT(*) FILTER (WHERE workout_date > CURRENT_DATE - 7) FROM workouts WHERE user_id = $1)::int AS workouts_this,
       (SELECT COUNT(*) FILTER (WHERE workout_date <= CURRENT_DATE - 7 AND workout_date > CURRENT_DATE - 14) FROM workouts WHERE user_id = $1)::int AS workouts_last,
       (SELECT COALESCE(SUM(length) FILTER (WHERE workout_date > CURRENT_DATE - 7), 0) FROM workouts WHERE user_id = $1)::int AS minutes_this,
       (SELECT COALESCE(SUM(length) FILTER (WHERE workout_date <= CURRENT_DATE - 7 AND workout_date > CURRENT_DATE - 14), 0) FROM workouts WHERE user_id = $1)::int AS minutes_last,
       (SELECT ROUND(AVG(total) FILTER (WHERE logged_on > CURRENT_DATE - 7))::int FROM
          (SELECT logged_on, SUM(calories) AS total FROM meal_logs WHERE user_id = $1 GROUP BY logged_on) t) AS calories_this,
       (SELECT ROUND(AVG(total) FILTER (WHERE logged_on <= CURRENT_DATE - 7 AND logged_on > CURRENT_DATE - 14))::int FROM
          (SELECT logged_on, SUM(calories) AS total FROM meal_logs WHERE user_id = $1 GROUP BY logged_on) t) AS calories_last,
       (SELECT ROUND(AVG(hours) FILTER (WHERE sleep_date > CURRENT_DATE - 7), 1) FROM sleep_logs WHERE user_id = $1) AS sleep_this,
       (SELECT ROUND(AVG(hours) FILTER (WHERE sleep_date <= CURRENT_DATE - 7 AND sleep_date > CURRENT_DATE - 14), 1) FROM sleep_logs WHERE user_id = $1) AS sleep_last,
       (SELECT COUNT(*) FILTER (WHERE status = 'finished' AND completion_date > CURRENT_DATE - 7) FROM media_entries WHERE user_id = $1)::int AS media_this,
       (SELECT COUNT(*) FILTER (WHERE status = 'finished' AND completion_date <= CURRENT_DATE - 7 AND completion_date > CURRENT_DATE - 14) FROM media_entries WHERE user_id = $1)::int AS media_last,
       (SELECT ROUND(AVG(rating) FILTER (WHERE logged_on > CURRENT_DATE - 7), 1) FROM mood_logs WHERE user_id = $1) AS mood_this,
       (SELECT ROUND(AVG(rating) FILTER (WHERE logged_on <= CURRENT_DATE - 7 AND logged_on > CURRENT_DATE - 14), 1) FROM mood_logs WHERE user_id = $1) AS mood_last`,
    [userId]
  );
  const row = result.rows[0];
  return [
    { key: "workouts", label: "Workouts", unit: "", this_week: row.workouts_this, last_week: row.workouts_last },
    { key: "minutes", label: "Workout time", unit: "min", this_week: row.minutes_this, last_week: row.minutes_last },
    { key: "calories", label: "Avg calories / day", unit: "cal", this_week: row.calories_this, last_week: row.calories_last },
    { key: "sleep", label: "Avg sleep", unit: "hrs", this_week: row.sleep_this, last_week: row.sleep_last },
    { key: "media", label: "Media finished", unit: "", this_week: row.media_this, last_week: row.media_last },
    { key: "mood", label: "Avg mood", unit: "★", this_week: row.mood_this, last_week: row.mood_last },
  ];
}

export async function fitnessSummary(userId) {
  const result = await pool.query(
    `SELECT COUNT(*)::int AS workouts, COALESCE(SUM(length), 0)::int AS minutes
     FROM workouts WHERE user_id = $1 AND workout_date > CURRENT_DATE - 7`,
    [userId]
  );
  const recent = await pool.query(
    `SELECT w.id, w.workout_date, w.length,
            COALESCE(STRING_AGG(e.name, ', ' ORDER BY e.id), '') AS exercise_names
     FROM workouts w LEFT JOIN workout_exercises e ON e.workout_id = w.id
     WHERE w.user_id = $1
     GROUP BY w.id ORDER BY w.workout_date DESC, w.created_at DESC LIMIT 3`,
    [userId]
  );
  return { ...result.rows[0], recent: recent.rows };
}

export async function moodFactors(userId) {
  const result = await pool.query(
    `WITH days AS (
       SELECT m.logged_on AS day, m.rating,
              EXISTS (SELECT 1 FROM workouts w WHERE w.user_id = $1 AND w.workout_date = m.logged_on) AS worked_out,
              (SELECT s.hours FROM sleep_logs s WHERE s.user_id = $1 AND s.sleep_date = m.logged_on) AS sleep_hours,
              EXISTS (SELECT 1 FROM media_entries e WHERE e.user_id = $1
                        AND COALESCE(e.completion_date, e.created_at::date) = m.logged_on) AS logged_media,
              (SELECT SUM(calories) FROM meal_logs ml WHERE ml.user_id = $1 AND ml.logged_on = m.logged_on) AS calories
       FROM mood_logs m
       WHERE m.user_id = $1 AND m.logged_on > CURRENT_DATE - 60
     )
     SELECT 'workout' AS factor,
            AVG(rating) FILTER (WHERE worked_out) AS with_avg, COUNT(*) FILTER (WHERE worked_out)::int AS with_n,
            AVG(rating) FILTER (WHERE NOT worked_out) AS without_avg, COUNT(*) FILTER (WHERE NOT worked_out)::int AS without_n
     FROM days
     UNION ALL
     SELECT 'sleep',
            AVG(rating) FILTER (WHERE sleep_hours >= 7), COUNT(*) FILTER (WHERE sleep_hours >= 7)::int,
            AVG(rating) FILTER (WHERE sleep_hours < 7), COUNT(*) FILTER (WHERE sleep_hours < 7)::int
     FROM days
     UNION ALL
     SELECT 'media',
            AVG(rating) FILTER (WHERE logged_media), COUNT(*) FILTER (WHERE logged_media)::int,
            AVG(rating) FILTER (WHERE NOT logged_media), COUNT(*) FILTER (WHERE NOT logged_media)::int
     FROM days`,
    [userId]
  );
  return result.rows;
}

export async function hasLoggedAnything(userId) {
  const result = await pool.query(`SELECT EXISTS (${FEED_SQL}) AS has_data`, [userId]);
  return result.rows[0].has_data;
}
