export function rowNutrition(row) {
  if (row.custom) {
    const calories = Number(row.calories);
    return {
      calories: Number.isFinite(calories) ? calories : 0,
      protein: null,
      carbs: null,
      fat: null,
      grams: null,
    };
  }
  const amount = Number(row.amount);
  const unit = row.portions.find((portion) => portion.label === row.unit);
  if (!unit || !Number.isFinite(amount) || amount <= 0) {
    return { calories: 0, protein: null, carbs: null, fat: null, grams: null };
  }
  const grams = amount * unit.grams;
  const scale = grams / 100;
  const scaled = (value) => (value === null ? null : value * scale);
  return {
    calories: Math.round(row.per_100g.calories * scale),
    protein: scaled(row.per_100g.protein),
    carbs: scaled(row.per_100g.carbs),
    fat: scaled(row.per_100g.fat),
    grams,
  };
}

export function totals(rows) {
  const sum = { calories: 0, protein: 0, carbs: 0, fat: 0 };
  for (const row of rows) {
    const n = rowNutrition(row);
    sum.calories += n.calories;
    sum.protein += n.protein ?? 0;
    sum.carbs += n.carbs ?? 0;
    sum.fat += n.fat ?? 0;
  }
  return sum;
}

export function macroText({ protein, carbs, fat }) {
  if (protein === null && carbs === null && fat === null) {
    return "";
  }
  const g = (value) => `${Math.round(value ?? 0)}g`;
  return `P ${g(protein)} · C ${g(carbs)} · F ${g(fat)}`;
}
