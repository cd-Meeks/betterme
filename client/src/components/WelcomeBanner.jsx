import { useState } from "react";
import { Link } from "react-router";

const STEPS = [
  { to: "/nutrition", icon: "🥗", text: "Set your daily calorie targets and log a meal" },
  { to: "/fitness", icon: "🏋️", text: "Log a workout" },
  { to: "/media", icon: "🎞️", text: "Add a book, movie or game" },
  { to: "/mood", icon: "🙂", text: "Rate how today went" },
];

export function WelcomeBanner({ username }) {
  const [hidden, setHidden] = useState(false);

  if (hidden) return null;

  return (
    <section className="welcome-banner">
      <button type="button" className="widget-remove welcome-close" onClick={() => setHidden(true)} aria-label="Hide welcome message">✕</button>
      <h2>Welcome to BetterMe, {username}! 👋</h2>
      <p className="muted">
        Your widgets fill in as you log things. A few good places to start:
      </p>
      <div className="welcome-steps">
        {STEPS.map((step) => (
          <Link key={step.to} to={step.to} className="welcome-step">
            <span aria-hidden="true">{step.icon}</span>
            {step.text}
          </Link>
        ))}
      </div>
      <p className="muted fine-print">Tip: drag widgets by their ⠿ handle, remove them with ✕, and switch to dark mode with ☾ up top.</p>
    </section>
  );
}
