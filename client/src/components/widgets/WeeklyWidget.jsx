import { useState } from "react";
import { EmptyState } from "../EmptyState";

const ICONS = { workouts: "🏋️", minutes: "⏱️", calories: "🥗", sleep: "😴", media: "🎞️", mood: "🙂" };

function change(row) {
  if (row.this_week === null || row.last_week === null) return null;
  const diff = Math.round((row.this_week - row.last_week) * 10) / 10;
  if (diff === 0) return { text: "Same as last week", className: "same" };
  const better = row.key === "calories" ? null : diff > 0;
  return {
    text: `${diff > 0 ? "▲" : "▼"} ${Math.abs(diff)} ${row.unit} from last week`.replace("  ", " "),
    className: better === null ? "same" : better ? "up" : "down",
  };
}

function show(value, unit) {
  if (value === null) return "—";
  return unit === "★" ? `${value}★` : value;
}

export function WeeklyWidget({ data }) {
  const [index, setIndex] = useState(0);
  const rows = data.rows;
  const row = rows[index];
  const empty = rows.every((r) => !r.this_week && !r.last_week);
  const delta = change(row);
  const max = Math.max(row.this_week ?? 0, row.last_week ?? 0, 1);

  function go(step) {
    setIndex((i) => (i + step + rows.length) % rows.length);
  }

  if (empty) {
    return <EmptyState icon="📅" text="Your weekly snapshot fills in as you log workouts, meals, sleep, media and mood." />;
  }

  return (
    <div
      className="weekly-carousel"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(-1);
        if (e.key === "ArrowRight") go(1);
      }}
    >
      <div className="weekly-stage">
        <button type="button" className="carousel-arrow" onClick={() => go(-1)} aria-label="Previous stat">‹</button>
        <div className="weekly-stat" key={row.key}>
          <span className="weekly-icon" aria-hidden="true">{ICONS[row.key]}</span>
          <span className="weekly-label">{row.label}</span>
          <span className="weekly-value">
            {show(row.this_week, row.unit)}
            {row.unit && row.unit !== "★" && row.this_week !== null && <small> {row.unit}</small>}
          </span>
          <span className="muted">this week</span>
          {delta && <span className={`delta delta-${delta.className}`}>{delta.text}</span>}
        </div>
        <button type="button" className="carousel-arrow" onClick={() => go(1)} aria-label="Next stat">›</button>
      </div>

      <div className="weekly-compare">
        {[["This week", row.this_week], ["Last week", row.last_week]].map(([label, value]) => (
          <div key={label} className="compare-row">
            <small className="muted">{label}</small>
            <div className="target-bar">
              <span className={label === "Last week" ? "faded" : ""} style={{ width: `${((value ?? 0) / max) * 100}%` }} />
            </div>
            <small>{show(value, row.unit)}</small>
          </div>
        ))}
      </div>

      <div className="carousel-dots">
        {rows.map((r, i) => (
          <button
            key={r.key}
            type="button"
            className={`dot-button ${i === index ? "active" : ""}`}
            onClick={() => setIndex(i)}
            aria-label={`Show ${r.label}`}
          />
        ))}
      </div>
    </div>
  );
}
