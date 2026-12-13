import { useEffect, useState } from "react";
import { api } from "../utils/api";
import { today } from "../utils/dates";
import { rowNutrition, totals, macroText } from "../utils/nutrition";
import { FoodSearch } from "./FoodSearch";

let nextKey = 1;

function rowFromFood(food) {
  const first = food.portions[0];
  const gramsOnly = first.label === "g";
  return {
    key: nextKey++,
    custom: false,
    fdc_id: food.fdc_id,
    name: food.brand ? `${food.name} (${food.brand})` : food.name,
    per_100g: food.per_100g,
    portions: food.portions,
    amount: gramsOnly ? 100 : 1,
    unit: first.label,
  };
}

function customRow(values = {}) {
  return { key: nextKey++, custom: true, name: "", amount: 1, unit: "serving", calories: "", ...values };
}

async function rowsFromMeal(meal) {
  return Promise.all(
    meal.ingredients.map(async (item) => {
      if (!item.fdc_id) {
        return customRow({ name: item.name, amount: item.amount, unit: item.unit, calories: item.calories });
      }
      const { food } = await api(`/api/foods/${item.fdc_id}`);
      return { ...rowFromFood(food), name: item.name, amount: item.amount, unit: item.unit };
    })
  );
}

export function MealBuilder({ editing, onSaved, onCancel }) {
  const [mode, setMode] = useState("build");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(today());
  const [calories, setCalories] = useState("");
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const [loadingMeal, setLoadingMeal] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setError("");
    if (!editing) {
      setTitle("");
      setCalories("");
      setRows([]);
      return;
    }
    setTitle(editing.title);
    setDate(editing.logged_on);
    if (!editing.ingredient_count) {
      setMode("quick");
      setCalories(editing.calories);
      setRows([]);
      return;
    }
    setMode("build");
    setLoadingMeal(true);
    api(`/api/meals/${editing.id}`)
      .then(({ meal }) => rowsFromMeal(meal))
      .then(setRows)
      .catch((err) => setError(err.message))
      .finally(() => setLoadingMeal(false));
  }, [editing]);

  function updateRow(key, changes) {
    setRows((list) => list.map((row) => (row.key === key ? { ...row, ...changes } : row)));
  }

  function removeRow(key) {
    setRows((list) => list.filter((row) => row.key !== key));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const body = { logged_on: date, title };
    if (mode === "quick") {
      body.calories = Number(calories);
    } else {
      if (rows.length === 0) {
        setError("Add at least one ingredient.");
        return;
      }
      body.ingredients = rows.map((row) =>
        row.custom
          ? { name: row.name, amount: Number(row.amount), unit: row.unit, calories: Number(row.calories) }
          : { fdc_id: row.fdc_id, amount: Number(row.amount), unit: row.unit }
      );
    }
    setSaving(true);
    try {
      if (editing) {
        await api(`/api/meals/${editing.id}`, { method: "PUT", body });
      } else {
        await api("/api/meals", { method: "POST", body });
      }
      setError("");
      setTitle("");
      setCalories("");
      setRows([]);
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const sum = totals(rows);

  return (
    <form className="card form-card meal-builder" onSubmit={handleSubmit}>
      <div className="builder-header">
        <h2>{editing ? "Edit meal" : "Log a meal"}</h2>
        <div className="tabs tabs-small">
          <button type="button" className={`tab ${mode === "build" ? "active" : ""}`} onClick={() => setMode("build")}>
            Build from ingredients
          </button>
          <button type="button" className={`tab ${mode === "quick" ? "active" : ""}`} onClick={() => setMode("quick")}>
            Quick add
          </button>
        </div>
      </div>
      {error && <p className="error-message">{error}</p>}

      <div className="form-grid">
        <div className="form-group span-2">
          <label htmlFor="meal-title">Meal name</label>
          <input id="meal-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Chicken and rice" required />
        </div>
        <div className="form-group">
          <label htmlFor="meal-date">Date</label>
          <input id="meal-date" type="date" max={today()} value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
        {mode === "quick" && (
          <div className="form-group">
            <label htmlFor="calories">Calories</label>
            <input id="calories" type="number" min="0" value={calories} onChange={(e) => setCalories(e.target.value)} required />
          </div>
        )}
      </div>

      {mode === "build" && (
        <>
          {loadingMeal && <p className="muted">Loading ingredients...</p>}
          {rows.length > 0 && (
            <div className="ingredient-rows">
              <div className="ingredient-row ingredient-head">
                <span>Ingredient</span><span>Amount</span><span>Unit</span><span>Calories</span><span />
              </div>
              {rows.map((row) => {
                const n = rowNutrition(row);
                return (
                  <div key={row.key} className="ingredient-row">
                    {row.custom ? (
                      <input aria-label="Ingredient name" placeholder="Custom ingredient" value={row.name} onChange={(e) => updateRow(row.key, { name: e.target.value })} required />
                    ) : (
                      <span className="ingredient-name" title={row.name}>
                        {row.name}
                        {n.grams !== null && <small className="muted"> · {Math.round(n.grams)} g</small>}
                      </span>
                    )}
                    <input aria-label="Amount" type="number" min="0.01" step="any" value={row.amount} onChange={(e) => updateRow(row.key, { amount: e.target.value })} required />
                    {row.custom ? (
                      <input aria-label="Unit" value={row.unit} onChange={(e) => updateRow(row.key, { unit: e.target.value })} />
                    ) : (
                      <select aria-label="Unit" value={row.unit} onChange={(e) => updateRow(row.key, { unit: e.target.value })}>
                        {row.portions.map((portion) => (
                          <option key={portion.label} value={portion.label}>
                            {portion.label === "g" || portion.label === "oz" ? portion.label : `${portion.label} (${Math.round(portion.grams)} g)`}
                          </option>
                        ))}
                      </select>
                    )}
                    {row.custom ? (
                      <input aria-label="Calories" type="number" min="0" placeholder="Total cal" value={row.calories} onChange={(e) => updateRow(row.key, { calories: e.target.value })} required />
                    ) : (
                      <strong className="ingredient-cal">{n.calories}</strong>
                    )}
                    <button type="button" className="btn btn-small btn-ghost" onClick={() => removeRow(row.key)} aria-label={`Remove ${row.name || "ingredient"}`}>✕</button>
                  </div>
                );
              })}
            </div>
          )}

          <div className="ingredient-add">
            <FoodSearch onPick={(food) => setRows((list) => [...list, rowFromFood(food)])} />
            <button type="button" className="btn btn-ghost" onClick={() => setRows((list) => [...list, customRow()])}>
              + Custom ingredient
            </button>
          </div>

          <div className="meal-total">
            <span>Total</span>
            <strong>{sum.calories} cal</strong>
            {rows.some((row) => !row.custom) && <small className="muted">{macroText(sum)}</small>}
          </div>
        </>
      )}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving || loadingMeal}>
          {saving ? "Saving..." : editing ? "Save changes" : "Log meal"}
        </button>
        {editing && <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>}
      </div>
      <p className="muted fine-print">Nutrition data from USDA FoodData Central. Custom ingredients use the calories you enter.</p>
    </form>
  );
}
