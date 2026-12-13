import { useState } from "react";
import { StarRating } from "../StarRating";
import { LineChart } from "../LineChart";
import { api } from "../../utils/api";
import { today } from "../../utils/dates";

export function MoodWidget({ data, onChange }) {
  const [error, setError] = useState("");
  const todayEntry = data.days.find((day) => day.logged_on === today());
  const points = [...data.days].reverse().map((day) => ({ label: day.logged_on, value: day.rating }));

  async function rate(rating) {
    try {
      if (todayEntry) {
        await api(`/api/moods/${todayEntry.id}`, {
          method: "PUT",
          body: { logged_on: todayEntry.logged_on, rating, note: todayEntry.note },
        });
      } else {
        await api("/api/moods", { method: "POST", body: { logged_on: today(), rating } });
      }
      setError("");
      onChange();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="mood-rate">
        <span className="widget-prompt">{todayEntry ? "Today" : "How was today?"}</span>
        <StarRating value={todayEntry?.rating ?? 0} onChange={rate} size="md" />
      </div>
      {error && <p className="error-message">{error}</p>}
      <div className="fill-chart">
        {points.length >= 2 ? (
          <LineChart points={points} unit="★" width={330} height={150} min={0} max={5} />
        ) : (
          <p className="muted center-text">Rate a couple of days and your mood graph will show up here.</p>
        )}
      </div>
      <p className={`mood-insight ${data.insight.factor ? "" : "muted"}`}>
        {data.insight.factor && <span aria-hidden="true">💡 </span>}
        {data.insight.text}
      </p>
    </>
  );
}
