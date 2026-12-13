import { useState } from "react";

function starFill(value, index) {
  if (value >= index + 1) return "full";
  if (value >= index + 0.5) return "half";
  return "empty";
}

export function StarRating({ value, onChange, size = "md" }) {
  const [hover, setHover] = useState(null);
  const shown = hover ?? value ?? 0;
  const interactive = Boolean(onChange);

  return (
    <span
      className={`stars stars-${size} ${interactive ? "stars-input" : ""}`}
      onMouseLeave={() => setHover(null)}
      aria-label={value ? `${value} out of 5 stars` : "No rating"}
    >
      {[0, 1, 2, 3, 4].map((index) => (
        <span key={index} className={`star star-${starFill(shown, index)}`}>
          ★
          {interactive && (
            <>
              <button
                type="button"
                className="star-hit star-hit-left"
                aria-label={`${index + 0.5} stars`}
                onMouseEnter={() => setHover(index + 0.5)}
                onClick={() => onChange(index + 0.5)}
              />
              <button
                type="button"
                className="star-hit star-hit-right"
                aria-label={`${index + 1} stars`}
                onMouseEnter={() => setHover(index + 1)}
                onClick={() => onChange(index + 1)}
              />
            </>
          )}
        </span>
      ))}
      {interactive && <span className="stars-value">{shown ? shown.toFixed(1) : "–"}</span>}
    </span>
  );
}
