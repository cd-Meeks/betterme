import { useEffect, useState } from "react";
import { api } from "../utils/api";

const ACTIVITIES = [
  { value: "sedentary", label: "Sedentary", hint: "Desk job, little exercise" },
  { value: "light", label: "Lightly active", hint: "Exercise 1–3 days a week" },
  { value: "moderate", label: "Moderately active", hint: "Exercise 3–5 days a week" },
  { value: "active", label: "Very active", hint: "Hard exercise 6–7 days a week" },
  { value: "very_active", label: "Extremely active", hint: "Physical job plus training" },
];

const GOALS = [
  { value: "cut", label: "Cut", hint: "Lose fat (about 1 lb a week)" },
  { value: "maintain", label: "Maintain", hint: "Stay where you are" },
  { value: "bulk", label: "Bulk", hint: "Gain muscle slowly" },
];

function emptyForm(latestWeight) {
  return { weight_lbs: latestWeight ?? "", feet: "", inches: "", age: "", sex: "", activity: "moderate", goal: "maintain" };
}

function formFromProfile(profile) {
  return {
    weight_lbs: profile.weight_lbs,
    feet: Math.floor(profile.height_in / 12),
    inches: Math.round((profile.height_in % 12) * 10) / 10,
    age: profile.age,
    sex: profile.sex,
    activity: profile.activity,
    goal: profile.goal,
  };
}

function Progress({ label, eaten, target, unit }) {
  const percent = target ? Math.min((eaten / target) * 100, 100) : 0;
  const over = eaten > target;
  return (
    <div className="target">
      <div className="target-top">
        <span>{label}</span>
        <span>
          <strong>{Math.round(eaten)}</strong>
          <span className="muted"> / {target}{unit}</span>
        </span>
      </div>
      <div className="target-bar">
        <span className={over ? "over" : ""} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

export function NutritionTargets({ latestWeight, refreshKey }) {
  const [summary, setSummary] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(emptyForm(latestWeight));
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/nutrition-profile")
      .then((data) => {
        setSummary(data);
        if (data.profile) setForm(formFromProfile(data.profile));
      })
      .catch((err) => setError(err.message));
  }, [refreshKey]);

  useEffect(() => {
    if (summary && !summary.profile && latestWeight && form.weight_lbs === "") {
      setForm((f) => ({ ...f, weight_lbs: latestWeight }));
    }
  }, [latestWeight, summary, form.weight_lbs]);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const data = await api("/api/nutrition-profile", {
        method: "PUT",
        body: {
          weight_lbs: Number(form.weight_lbs),
          height_in: Number(form.feet) * 12 + Number(form.inches || 0),
          age: Number(form.age),
          sex: form.sex,
          activity: form.activity,
          goal: form.goal,
        },
      });
      setSummary(data);
      setEditing(false);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  if (!summary) {
    return <section className="card targets-card"><p className="muted">Loading targets...</p></section>;
  }

  const showForm = editing || !summary.profile;
  const { targets, today } = summary;

  return (
    <section className="card targets-card">
      <div className="builder-header">
        <h2>Daily targets</h2>
        {summary.profile && !editing && (
          <button type="button" className="btn btn-small btn-ghost" onClick={() => setEditing(true)}>Edit my info</button>
        )}
      </div>
      {error && <p className="error-message">{error}</p>}

      {!showForm && targets && (
        <>
          <div className="targets-grid">
            <Progress label="Calories" eaten={today.calories} target={targets.calories} unit="" />
            <Progress label="Protein" eaten={today.protein} target={targets.protein} unit="g" />
            <Progress label="Carbs" eaten={today.carbs} target={targets.carbs} unit="g" />
            <Progress label="Fat" eaten={today.fat} target={targets.fat} unit="g" />
          </div>
          <p className="muted fine-print">
            Maintenance is about {targets.maintenance} cal/day. Goal: {GOALS.find((g) => g.value === summary.profile.goal).label.toLowerCase()}.
            {targets.hit_floor && " Your target was raised to a safe minimum."} Macros only count meals built from ingredients.
            This is an estimate (Mifflin-St Jeor), not medical advice.
          </p>
        </>
      )}

      {showForm && (
        <form onSubmit={handleSubmit}>
          {!summary.profile && <p className="muted">Fill this in once to get daily calorie and macro targets.</p>}
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="t-weight">Weight (lbs)</label>
              <input id="t-weight" type="number" min="50" max="1000" step="0.1" value={form.weight_lbs} onChange={(e) => update("weight_lbs", e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Height</label>
              <div className="inline-inputs">
                <input aria-label="Feet" type="number" min="3" max="8" placeholder="ft" value={form.feet} onChange={(e) => update("feet", e.target.value)} required />
                <input aria-label="Inches" type="number" min="0" max="11.9" step="0.1" placeholder="in" value={form.inches} onChange={(e) => update("inches", e.target.value)} />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="t-age">Age</label>
              <input id="t-age" type="number" min="13" max="100" value={form.age} onChange={(e) => update("age", e.target.value)} required />
            </div>
            <div className="form-group">
              <label htmlFor="t-sex">Sex (used by the formula)</label>
              <select id="t-sex" value={form.sex} onChange={(e) => update("sex", e.target.value)} required>
                <option value="" disabled>Choose...</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>
            <div className="form-group span-2">
              <label htmlFor="t-activity">Activity level</label>
              <select id="t-activity" value={form.activity} onChange={(e) => update("activity", e.target.value)}>
                {ACTIVITIES.map((a) => (
                  <option key={a.value} value={a.value}>{a.label} ({a.hint})</option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label>Goal</label>
            <div className="goal-options">
              {GOALS.map((g) => (
                <label key={g.value} className={`goal-option ${form.goal === g.value ? "selected" : ""}`}>
                  <input type="radio" name="goal" value={g.value} checked={form.goal === g.value} onChange={() => update("goal", g.value)} />
                  <strong>{g.label}</strong>
                  <small className="muted">{g.hint}</small>
                </label>
              ))}
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary">{summary.profile ? "Update targets" : "Get my targets"}</button>
            {summary.profile && <button type="button" className="btn btn-ghost" onClick={() => { setEditing(false); setForm(formFromProfile(summary.profile)); }}>Cancel</button>}
          </div>
        </form>
      )}
    </section>
  );
}
