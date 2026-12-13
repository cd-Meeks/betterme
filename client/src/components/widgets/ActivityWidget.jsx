import { useState } from "react";
import { relativeDay } from "../../utils/dates";
import { EmptyState } from "../EmptyState";

const CATEGORIES = [
  { kind: "media", label: "Media", icon: "🎞️" },
  { kind: "fitness", label: "Workouts", icon: "🏋️" },
  { kind: "nutrition", label: "Meals", icon: "🥗" },
  { kind: "weight", label: "Weigh-ins", icon: "⚖️" },
  { kind: "sleep", label: "Sleep", icon: "😴" },
  { kind: "mood", label: "Mood", icon: "🙂" },
];

export function ActivityWidget({ data }) {
  const slides = CATEGORIES.map((category) => ({
    ...category,
    items: data.items.filter((item) => item.kind === category.kind),
  })).filter((slide) => slide.items.length > 0);
  const [index, setIndex] = useState(0);

  if (slides.length === 0) {
    return <EmptyState icon="📰" text="Everything you log shows up here, sorted by category." />;
  }

  const slide = slides[Math.min(index, slides.length - 1)];

  function go(step) {
    setIndex((i) => (Math.min(i, slides.length - 1) + step + slides.length) % slides.length);
  }

  return (
    <div
      className="carousel"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(-1);
        if (e.key === "ArrowRight") go(1);
      }}
    >
      <div className="carousel-header">
        <button type="button" className="carousel-arrow carousel-arrow-small" onClick={() => go(-1)} aria-label="Previous category">‹</button>
        <span className="carousel-title">
          <span aria-hidden="true">{slide.icon}</span> {slide.label}
        </span>
        <button type="button" className="carousel-arrow carousel-arrow-small" onClick={() => go(1)} aria-label="Next category">›</button>
      </div>
      <ul className="feed fill-list" key={slide.kind}>
        {slide.items.map((item) => (
          <li key={`${item.kind}-${item.id}`}>
            <span className="grow feed-label">{item.label}</span>
            <small className="muted nowrap">{relativeDay(item.date)}</small>
          </li>
        ))}
      </ul>
      <div className="carousel-dots">
        {slides.map((s, i) => (
          <button
            key={s.kind}
            type="button"
            className={`dot-button ${s.kind === slide.kind ? "active" : ""}`}
            onClick={() => setIndex(i)}
            aria-label={`Show ${s.label}`}
          />
        ))}
      </div>
    </div>
  );
}
