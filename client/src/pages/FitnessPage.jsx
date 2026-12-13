import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useRequireUser } from "../hooks/useRequireUser";
import { useFetch } from "../hooks/useFetch";
import { PageStatus } from "../components/PageStatus";
import { api } from "../utils/api";
import { today, formatDate, formatMinutes } from "../utils/dates";

const EMPTY_EXERCISE = { name: "", sets: "", reps: "", weight: "" };

export default function FitnessPage() {
  const user = useRequireUser();
  const navigate = useNavigate();
  const { data, error, loading } = useFetch(user && "/api/workouts");
  const [workout, setWorkout] = useState({ workout_date: today(), length: "", notes: "" });
  const [exercises, setExercises] = useState([{ ...EMPTY_EXERCISE }]);
  const [formError, setFormError] = useState("");

  function updateExercise(index, field, value) {
    setExercises((list) => list.map((ex, i) => (i === index ? { ...ex, [field]: value } : ex)));
  }

  function removeExercise(index) {
    setExercises((list) => list.filter((_, i) => i !== index));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const toNumber = (value) => (value === "" ? null : Number(value));
    try {
      const { workout: saved } = await api("/api/workouts", {
        method: "POST",
        body: {
          workout_date: workout.workout_date,
          length: toNumber(workout.length),
          notes: workout.notes,
          exercises: exercises
            .filter((ex) => ex.name.trim() !== "")
            .map((ex) => ({ name: ex.name, sets: toNumber(ex.sets), reps: toNumber(ex.reps), weight: toNumber(ex.weight) })),
        },
      });
      navigate(`/fitness/${saved.id}`);
    } catch (err) {
      setFormError(err.message);
    }
  }

  if (!user) return null;

  return (
    <div>
      <div className="page-header">
        <h1>🏋️ Fitness</h1>
      </div>

      <form className="card form-card" onSubmit={handleSubmit}>
        <h2>Log a workout</h2>
        {formError && <p className="error-message">{formError}</p>}
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="workout_date">Date</label>
            <input id="workout_date" type="date" max={today()} value={workout.workout_date} onChange={(e) => setWorkout({ ...workout, workout_date: e.target.value })} required />
          </div>
          <div className="form-group">
            <label htmlFor="length">Length (min)</label>
            <input id="length" type="number" min="0" value={workout.length} onChange={(e) => setWorkout({ ...workout, length: e.target.value })} />
          </div>
          <div className="form-group">
            <label htmlFor="notes">Notes</label>
            <input id="notes" value={workout.notes} onChange={(e) => setWorkout({ ...workout, notes: e.target.value })} />
          </div>
        </div>

        <h3 className="subhead">Exercises</h3>
        <div className="exercise-rows">
          <div className="exercise-row exercise-head">
            <span>Exercise</span><span>Sets</span><span>Reps</span><span>Weight</span><span />
          </div>
          {exercises.map((ex, i) => (
            <div key={i} className="exercise-row">
              <input aria-label="Exercise name" placeholder="Bench Press" value={ex.name} onChange={(e) => updateExercise(i, "name", e.target.value)} />
              <input aria-label="Sets" type="number" min="0" value={ex.sets} onChange={(e) => updateExercise(i, "sets", e.target.value)} />
              <input aria-label="Reps" type="number" min="0" value={ex.reps} onChange={(e) => updateExercise(i, "reps", e.target.value)} />
              <input aria-label="Weight" type="number" min="0" step="0.5" value={ex.weight} onChange={(e) => updateExercise(i, "weight", e.target.value)} />
              <button type="button" className="btn btn-small btn-ghost" onClick={() => removeExercise(i)} disabled={exercises.length === 1} aria-label="Remove exercise">✕</button>
            </div>
          ))}
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={() => setExercises([...exercises, { ...EMPTY_EXERCISE }])}>+ Add exercise</button>
          <button type="submit" className="btn btn-primary">Save workout</button>
        </div>
      </form>

      <h2>History</h2>
      <PageStatus loading={loading && !data} error={error} />
      {data && data.workouts.length === 0 && <p className="muted">No workouts yet.</p>}
      {data && (
        <ul className="entry-list">
          {data.workouts.map((w) => (
            <li key={w.id} className="card entry">
              <Link to={`/fitness/${w.id}`} className="grow entry-link">
                <strong>{formatDate(w.workout_date)}</strong>
                <small className="muted">
                  {w.exercise_count} exercise{w.exercise_count === 1 ? "" : "s"}
                  {w.exercise_names ? ` · ${w.exercise_names}` : ""}
                </small>
              </Link>
              {w.length && <span className="pill">{formatMinutes(w.length)}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
