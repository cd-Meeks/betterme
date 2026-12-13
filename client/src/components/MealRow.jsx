import { useState } from "react";
import { api } from "../utils/api";
import { macroText } from "../utils/nutrition";
import { ConfirmDelete } from "./ConfirmDelete";

export function MealRow({ meal, onEdit, onLogAgain, onDelete }) {
  const [open, setOpen] = useState(false);
  const [ingredients, setIngredients] = useState(null);

  async function toggle() {
    if (!open && !ingredients) {
      const data = await api(`/api/meals/${meal.id}`);
      setIngredients(data.meal.ingredients);
    }
    setOpen(!open);
  }

  const macros = macroText(meal);

  return (
    <li className="meal-row">
      <div className="meal-row-main">
        <span className="grow">
          <span>{meal.title}</span>
          {meal.ingredient_count > 0 && (
            <button type="button" className="link-button" onClick={toggle}>
              {open ? "▾" : "▸"} {meal.ingredient_count} ingredient{meal.ingredient_count === 1 ? "" : "s"}
              {macros && <span className="muted"> · {macros}</span>}
            </button>
          )}
        </span>
        <span className="muted nowrap">{meal.calories} cal</span>
        <button type="button" className="btn btn-small btn-ghost" onClick={onLogAgain} title="Log this meal again today">Log again</button>
        <button type="button" className="btn btn-small btn-ghost" onClick={onEdit}>Edit</button>
        <ConfirmDelete onConfirm={onDelete} />
      </div>
      {open && ingredients && (
        <ul className="ingredient-list">
          {ingredients.map((item) => (
            <li key={item.id}>
              <span className="grow">
                {item.name}
                <small className="muted">
                  {" "}· {item.amount} {item.unit}
                  {item.grams !== null && item.unit !== "g" ? ` (${Math.round(item.grams)} g)` : ""}
                </small>
              </span>
              <span className="muted">{item.calories} cal</span>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
