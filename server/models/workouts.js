import pool from "../db/connection.js";

export async function listWorkouts(userId) {
  const result = await pool.query(
    `SELECT w.id, w.workout_date, w.notes, w.length, w.created_at,
            COUNT(e.id)::int AS exercise_count,
            COALESCE(STRING_AGG(e.name, ', ' ORDER BY e.id), '') AS exercise_names
     FROM workouts w
     LEFT JOIN workout_exercises e ON e.workout_id = w.id
     WHERE w.user_id = $1
     GROUP BY w.id
     ORDER BY w.workout_date DESC, w.created_at DESC`,
    [userId]
  );
  return result.rows;
}

export async function getWorkout(userId, id) {
  const workout = await pool.query(
    "SELECT id, workout_date, notes, length, created_at FROM workouts WHERE id = $1 AND user_id = $2",
    [id, userId]
  );
  if (!workout.rows[0]) {
    return null;
  }
  const exercises = await pool.query(
    "SELECT id, name, sets, reps, weight FROM workout_exercises WHERE workout_id = $1 ORDER BY id",
    [id]
  );
  return { ...workout.rows[0], exercises: exercises.rows };
}

export async function createWorkout(userId, { workout_date, notes, length, exercises }) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      "INSERT INTO workouts (user_id, workout_date, notes, length) VALUES ($1, $2, $3, $4) RETURNING id",
      [userId, workout_date, notes, length]
    );
    const workoutId = result.rows[0].id;
    for (const exercise of exercises) {
      await client.query(
        "INSERT INTO workout_exercises (workout_id, name, sets, reps, weight) VALUES ($1, $2, $3, $4, $5)",
        [workoutId, exercise.name, exercise.sets, exercise.reps, exercise.weight]
      );
    }
    await client.query("COMMIT");
    return getWorkout(userId, workoutId);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function updateWorkout(userId, id, { workout_date, notes, length }) {
  const result = await pool.query(
    `UPDATE workouts SET workout_date = $3, notes = $4, length = $5
     WHERE id = $1 AND user_id = $2 RETURNING id`,
    [id, userId, workout_date, notes, length]
  );
  return result.rows[0] ? getWorkout(userId, id) : null;
}

export async function deleteWorkout(userId, id) {
  const result = await pool.query("DELETE FROM workouts WHERE id = $1 AND user_id = $2", [id, userId]);
  return result.rowCount > 0;
}

export async function addExercise(userId, workoutId, { name, sets, reps, weight }) {
  const result = await pool.query(
    `INSERT INTO workout_exercises (workout_id, name, sets, reps, weight)
     SELECT w.id, $3, $4, $5, $6 FROM workouts w WHERE w.id = $1 AND w.user_id = $2
     RETURNING id, name, sets, reps, weight`,
    [workoutId, userId, name, sets, reps, weight]
  );
  return result.rows[0] || null;
}

export async function updateExercise(userId, id, { name, sets, reps, weight }) {
  const result = await pool.query(
    `UPDATE workout_exercises e SET name = $3, sets = $4, reps = $5, weight = $6
     FROM workouts w
     WHERE e.id = $1 AND e.workout_id = w.id AND w.user_id = $2
     RETURNING e.id, e.name, e.sets, e.reps, e.weight`,
    [id, userId, name, sets, reps, weight]
  );
  return result.rows[0] || null;
}

export async function deleteExercise(userId, id) {
  const result = await pool.query(
    `DELETE FROM workout_exercises e USING workouts w
     WHERE e.id = $1 AND e.workout_id = w.id AND w.user_id = $2`,
    [id, userId]
  );
  return result.rowCount > 0;
}
