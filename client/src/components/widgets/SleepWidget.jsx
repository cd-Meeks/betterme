import { BarChart } from "../BarChart";
import { EmptyState } from "../EmptyState";

export function SleepWidget({ data }) {
  const nights = [...data.nights].reverse();
  const average = nights.length
    ? (nights.reduce((sum, night) => sum + night.hours, 0) / nights.length).toFixed(1)
    : null;

  if (nights.length === 0) {
    return <EmptyState icon="😴" text="No sleep logged this week. Add last night to start your graph." to="/sleep" linkText="Log sleep" />;
  }

  return (
    <>
      <div className="stat-row">
        <div className="stat">
          <span className="stat-number">{average ?? "—"}</span>
          <span className="stat-label">avg hrs, last 7 nights</span>
        </div>
        <div className="stat">
          <span className="stat-number">{nights.length ? `${nights[nights.length - 1].quality}/5` : "—"}</span>
          <span className="stat-label">last night's quality</span>
        </div>
      </div>
      {nights.length > 0 ? (
        <BarChart
          height={110}
          width={330}
          unit=" hrs"
          goal={8}
          bars={nights.map((night) => ({
            label: night.sleep_date,
            short: new Date(night.sleep_date + "T00:00").toLocaleDateString("en-US", { weekday: "short" }).slice(0, 2),
            value: night.hours,
          }))}
        />
      ) : (
        <p className="muted">No sleep logged this week.</p>
      )}
    </>
  );
}
