import { useState } from "react";
import { useRequireUser } from "../hooks/useRequireUser";
import { useFetch } from "../hooks/useFetch";
import { PageStatus } from "../components/PageStatus";
import { ConfirmDelete } from "../components/ConfirmDelete";
import { BarChart } from "../components/BarChart";
import { LineChart } from "../components/LineChart";
import { api } from "../utils/api";
import { today, formatDate, relativeDay } from "../utils/dates";
import { MealBuilder } from "../components/MealBuilder";
import { MealRow } from "../components/MealRow";
import { NutritionTargets } from "../components/NutritionTargets";

function groupByDay(meals) {
  const groups = [];
  for (const meal of meals) {
    const last = groups[groups.length - 1];
    if (last && last.date === meal.logged_on) {
      last.meals.push(meal);
      last.total += meal.calories;
    } else {
      groups.push({ date: meal.logged_on, meals: [meal], total: meal.calories });
    }
  }
  return groups;
}

export default function NutritionPage() {
  const user = useRequireUser();
  const meals = useFetch(user && "/api/meals?days=14");
  const weights = useFetch(user && "/api/weights");
  const [editingMeal, setEditingMeal] = useState(null);
  const [weight, setWeight] = useState({ logged_on: today(), weight: "" });
  const [error, setError] = useState("");

  async function run(action, after) {
    try {
      await action();
      setError("");
      after?.();
      meals.reload();
      weights.reload();
    } catch (err) {
      setError(err.message);
    }
  }

  async function logAgain(meal) {
    await run(async () => {
      if (meal.ingredient_count > 0) {
        const { meal: full } = await api(`/api/meals/${meal.id}`);
        await api("/api/meals", {
          method: "POST",
          body: {
            logged_on: today(),
            title: full.title,
            ingredients: full.ingredients.map((item) =>
              item.fdc_id
                ? { fdc_id: item.fdc_id, amount: item.amount, unit: item.unit }
                : { name: item.name, amount: item.amount, unit: item.unit, calories: item.calories }
            ),
          },
        });
      } else {
        await api("/api/meals", { method: "POST", body: { logged_on: today(), title: meal.title, calories: meal.calories } });
      }
    });
  }

  function saveWeight(e) {
    e.preventDefault();
    run(
      () => api("/api/weights", { method: "POST", body: { ...weight, weight: Number(weight.weight) } }),
      () => setWeight({ logged_on: today(), weight: "" })
    );
  }

  if (!user) return null;

  const daily = meals.data?.daily || [];
  const weightList = weights.data?.weights || [];

  return (
    <div>
      <div className="page-header">
        <h1>🥗 Nutrition</h1>
      </div>
      {error && <p className="error-message">{error}</p>}

      <NutritionTargets
        latestWeight={weights.data?.weights.at(-1)?.weight ?? null}
        refreshKey={meals.data}
      />

      <MealBuilder
        editing={editingMeal}
        onSaved={() => {
          setEditingMeal(null);
          meals.reload();
        }}
        onCancel={() => setEditingMeal(null)}
      />

      <div className="two-col">
        <section className="card">
          <h2>Calories, last 14 days</h2>
          <BarChart
            unit=" cal"
            bars={daily.map((d) => ({ label: d.date, short: String(Number(d.date.slice(8))), value: d.calories }))}
          />
        </section>
        <section className="card">
          <h2>Weight over time</h2>
          <form className="weigh-in-form" onSubmit={saveWeight}>
            <input aria-label="Weight in pounds" type="number" min="0" step="0.1" placeholder="Weight (lbs)" value={weight.weight} onChange={(e) => setWeight({ ...weight, weight: e.target.value })} required />
            <input aria-label="Weigh-in date" type="date" max={today()} value={weight.logged_on} onChange={(e) => setWeight({ ...weight, logged_on: e.target.value })} required />
            <button type="submit" className="btn btn-primary btn-small">Log weigh-in</button>
          </form>
          <LineChart unit=" lbs" points={weightList.map((w) => ({ label: w.logged_on, value: w.weight }))} />
          {weightList.length > 0 && (
            <details className="weigh-ins">
              <summary>All weigh-ins ({weightList.length})</summary>
              <ul className="simple-list">
                {[...weightList].reverse().map((w) => (
                  <li key={w.id}>
                    <span className="grow">{formatDate(w.logged_on)} · <strong>{w.weight} lbs</strong></span>
                    <ConfirmDelete onConfirm={() => run(() => api(`/api/weights/${w.id}`, { method: "DELETE" }))} />
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>
      </div>

      <h2>Meals, last 14 days</h2>
      <PageStatus loading={meals.loading && !meals.data} error={meals.error} />
      {meals.data && meals.data.meals.length === 0 && <p className="muted">No meals logged yet.</p>}
      {meals.data &&
        groupByDay(meals.data.meals).map((group) => (
          <section key={group.date} className="card day-group">
            <header className="day-header">
              <strong>{relativeDay(group.date)}</strong>
              <span className="pill">{group.total} cal</span>
            </header>
            <ul className="meal-list">
              {group.meals.map((m) => (
                <MealRow
                  key={`${m.id}-${m.calories}-${m.ingredient_count}`}
                  meal={m}
                  onEdit={() => {
                    setEditingMeal(m);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  onLogAgain={() => logAgain(m)}
                  onDelete={() => run(() => api(`/api/meals/${m.id}`, { method: "DELETE" }))}
                />
              ))}
            </ul>
          </section>
        ))}
    </div>
  );
}
