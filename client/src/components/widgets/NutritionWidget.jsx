import { useState } from "react";
import { Link } from "react-router";
import { BarChart } from "../BarChart";
import { api } from "../../utils/api";
import { today } from "../../utils/dates";

export function NutritionWidget({ data, onChange }) {
  const [title, setTitle] = useState("");
  const [calories, setCalories] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await api("/api/meals", { method: "POST", body: { logged_on: today(), title, calories: Number(calories) } });
      setTitle("");
      setCalories("");
      setError("");
      onChange();
    } catch (err) {
      setError(err.message);
    }
  }

  const bars = data.daily.map((day) => ({
    label: day.date,
    short: new Date(day.date + "T00:00").toLocaleDateString("en-US", { weekday: "short" }).slice(0, 2),
    value: day.calories,
  }));

  return (
    <>
      <div className="stat-row">
        <div className="stat">
          <span className="stat-number">
            {data.today}
            {data.targets && <span className="stat-of"> / {data.targets.calories}</span>}
          </span>
          <span className="stat-label">{data.targets ? "cal today / target" : "calories today"}</span>
        </div>
        <div className="stat">
          <span className="stat-number">{data.latest_weight ? `${data.latest_weight.weight} lbs` : "—"}</span>
          <span className="stat-label">latest weight</span>
        </div>
      </div>
      {!data.targets && (
        <Link to="/nutrition" className="widget-hint">Set your daily calorie and macro targets →</Link>
      )}
      {data.targets && (
        <div className="mini-macros">
          {["protein", "carbs", "fat"].map((macro) => (
            <div key={macro} className="mini-macro">
              <small className="muted">{macro[0].toUpperCase() + macro.slice(1)}</small>
              <div className="target-bar">
                <span
                  className={data.today_macros[macro] > data.targets[macro] ? "over" : ""}
                  style={{ width: `${Math.min((data.today_macros[macro] / data.targets[macro]) * 100, 100)}%` }}
                />
              </div>
              <small>{Math.round(data.today_macros[macro])}/{data.targets[macro]}g</small>
            </div>
          ))}
        </div>
      )}
      <BarChart bars={bars} unit=" cal" height={110} width={330} goal={data.targets?.calories} />
      <form className="quick-add" onSubmit={handleSubmit}>
        <input placeholder="Meal" value={title} onChange={(e) => setTitle(e.target.value)} required />
        <input placeholder="Cal" type="number" min="0" value={calories} onChange={(e) => setCalories(e.target.value)} required />
        <button className="btn btn-primary btn-small" type="submit">Add</button>
      </form>
      {error && <p className="error-message">{error}</p>}
    </>
  );
}
