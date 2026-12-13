import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useRequireUser } from "../hooks/useRequireUser";
import { useFetch } from "../hooks/useFetch";
import { PageStatus } from "../components/PageStatus";
import { ConfirmDelete } from "../components/ConfirmDelete";
import { api } from "../utils/api";
import { today, formatDate, formatMinutes } from "../utils/dates";

const EMPTY_EXERCISE = { name: "", sets: "", reps: "", weight: "" };
const toNumber = (value) => (value === "" || value === null ? null : Number(value));

function ExerciseForm({ initial, onSave, onCancel, submitLabel }) {
  const [ex, setEx] = useState(initial);

  function handleSubmit(e) {
    e.preventDefault();
    onSave({ name: ex.name, sets: toNumber(ex.sets), reps: toNumber(ex.reps), weight: toNumber(ex.weight) }).then((ok) => {
      if (ok && !onCancel) setEx(EMPTY_EXERCISE);
    });
  }

  return (
    <form className="exercise-row" onSubmit={handleSubmit}>
      <input aria-label="Exercise name" placeholder="Exercise" value={ex.name} onChange={(e) => setEx({ ...ex, name: e.target.value })} required />
      <input aria-label="Sets" type="number" min="0" placeholder="Sets" value={ex.sets ?? ""} onChange={(e) => setEx({ ...ex, sets: e.target.value })} />
      <input aria-label="Reps" type="number" min="0" placeholder="Reps" value={ex.reps ?? ""} onChange={(e) => setEx({ ...ex, reps: e.target.value })} />
      <input aria-label="Weight" type="number" min="0" step="0.5" placeholder="Weight" value={ex.weight ?? ""} onChange={(e) => setEx({ ...ex, weight: e.target.value })} />
      <span className="row-buttons">
        <button type="submit" className="btn btn-small btn-primary">{submitLabel}</button>
        {onCancel && <button type="button" className="btn btn-small btn-ghost" onClick={onCancel}>Cancel</button>}
      </span>
    </form>
  );
}

export default function WorkoutDetail() {
  const user = useRequireUser();
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, error, loading, reload } = useFetch(user && `/api/workouts/${id}`);
  const [editingId, setEditingId] = useState(null);
  const [editingWorkout, setEditingWorkout] = useState(null);
  const [actionError, setActionError] = useState("");

  async function run(action) {
    try {
      await action();
      setActionError("");
      await reload();
      return true;
    } catch (err) {
      setActionError(err.message);
      return false;
    }
  }

  async function saveWorkout(e) {
    e.preventDefault();
    const ok = await run(() =>
      api(`/api/workouts/${id}`, {
        method: "PUT",
        body: { ...editingWorkout, length: toNumber(editingWorkout.length) },
      })
    );
    if (ok) setEditingWorkout(null);
  }

  async function deleteWorkout() {
    await api(`/api/workouts/${id}`, { method: "DELETE" });
    navigate("/fitness");
  }

  if (!user) return null;
  if (!data) return <PageStatus loading={loading} error={error} />;

  const workout = data.workout;

  return (
    <div>
      <Link to="/fitness" className="back-link">← All workouts</Link>
      <div className="page-header">
        <div>
          <h1>Workout · {formatDate(workout.workout_date)}</h1>
          <p className="muted">
            {workout.length ? formatMinutes(workout.length) : "No length logged"}
            {workout.notes ? ` · ${workout.notes}` : ""}
          </p>
        </div>
        <div className="entry-actions">
          <button
            type="button"
            className="btn btn-small btn-ghost"
            onClick={() => setEditingWorkout({ workout_date: workout.workout_date, length: workout.length ?? "", notes: workout.notes || "" })}
          >
            Edit details
          </button>
          <ConfirmDelete onConfirm={deleteWorkout} label="Delete workout" />
        </div>
      </div>

      {actionError && <p className="error-message">{actionError}</p>}

      {editingWorkout && (
        <form className="card form-card" onSubmit={saveWorkout}>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="workout_date">Date</label>
              <input id="workout_date" type="date" max={today()} value={editingWorkout.workout_date} onChange={(e) => setEditingWorkout({ ...editingWorkout, workout_date: e.target.value })} required />
            </div>
            <div className="form-group">
              <label htmlFor="length">Length (min)</label>
              <input id="length" type="number" min="0" value={editingWorkout.length} onChange={(e) => setEditingWorkout({ ...editingWorkout, length: e.target.value })} />
            </div>
            <div className="form-group">
              <label htmlFor="notes">Notes</label>
              <input id="notes" value={editingWorkout.notes} onChange={(e) => setEditingWorkout({ ...editingWorkout, notes: e.target.value })} />
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary">Save</button>
            <button type="button" className="btn btn-ghost" onClick={() => setEditingWorkout(null)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="card">
        <div className="exercise-rows">
          <div className="exercise-row exercise-head">
            <span>Exercise</span><span>Sets</span><span>Reps</span><span>Weight</span><span />
          </div>
          {workout.exercises.map((ex) =>
            editingId === ex.id ? (
              <ExerciseForm
                key={ex.id}
                initial={ex}
                submitLabel="Save"
                onCancel={() => setEditingId(null)}
                onSave={async (body) => {
                  const ok = await run(() => api(`/api/exercises/${ex.id}`, { method: "PUT", body }));
                  if (ok) setEditingId(null);
                  return ok;
                }}
              />
            ) : (
              <div key={ex.id} className="exercise-row exercise-static">
                <strong>{ex.name}</strong>
                <span>{ex.sets ?? "—"}</span>
                <span>{ex.reps ?? "—"}</span>
                <span>{ex.weight !== null ? `${ex.weight} lbs` : "—"}</span>
                <span className="row-buttons">
                  <button type="button" className="btn btn-small btn-ghost" onClick={() => setEditingId(ex.id)}>Edit</button>
                  <ConfirmDelete onConfirm={() => run(() => api(`/api/exercises/${ex.id}`, { method: "DELETE" }))} />
                </span>
              </div>
            )
          )}
          <ExerciseForm
            initial={EMPTY_EXERCISE}
            submitLabel="Add"
            onSave={(body) => run(() => api(`/api/workouts/${id}/exercises`, { method: "POST", body }))}
          />
        </div>
      </div>
    </div>
  );
}
