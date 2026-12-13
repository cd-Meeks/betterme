import { Link } from "react-router";
import { relativeDay, formatMinutes } from "../../utils/dates";
import { EmptyState } from "../EmptyState";

export function FitnessWidget({ data }) {
  if (data.recent.length === 0) {
    return <EmptyState icon="🏋️" text="No workouts yet. Log one and it'll show up here." to="/fitness" linkText="Log a workout" />;
  }

  return (
    <>
      <div className="stat-row">
        <div className="stat">
          <span className="stat-number">{data.workouts}</span>
          <span className="stat-label">workouts this week</span>
        </div>
        <div className="stat">
          <span className="stat-number">{formatMinutes(data.minutes) || "0 min"}</span>
          <span className="stat-label">total time</span>
        </div>
      </div>
      {data.recent.length > 0 && (
        <ul className="widget-list fill-list">
          {data.recent.map((workout) => (
            <li key={workout.id}>
              <Link to={`/fitness/${workout.id}`} className="grow">
                <strong>{relativeDay(workout.workout_date)}</strong>
                <small className="muted one-line">{workout.exercise_names || "No exercises logged"}</small>
              </Link>
              {workout.length && <span className="pill">{formatMinutes(workout.length)}</span>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
