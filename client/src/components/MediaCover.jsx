import { useState } from "react";

const ICONS = { book: "📖", movie: "🎬", game: "🎮" };

export function MediaCover({ url, type, size = "md" }) {
  const [broken, setBroken] = useState(false);

  if (!url || broken) {
    return (
      <span className={`cover cover-${size} cover-${type} cover-empty`} aria-hidden="true">
        {ICONS[type]}
      </span>
    );
  }

  return (
    <img
      className={`cover cover-${size} cover-${type}`}
      src={url}
      alt=""
      loading="lazy"
      onError={() => setBroken(true)}
    />
  );
}
