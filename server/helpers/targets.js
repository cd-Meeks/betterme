export const ACTIVITY_FACTORS = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

const GOAL_ADJUSTMENT = { cut: -500, maintain: 0, bulk: 300 };
const PROTEIN_PER_LB = { cut: 1.0, maintain: 0.8, bulk: 0.9 };
const MIN_CALORIES = { male: 1500, female: 1200 };

export function calculateTargets(profile) {
  const kg = profile.weight_lbs * 0.4536;
  const cm = profile.height_in * 2.54;
  const bmr = 10 * kg + 6.25 * cm - 5 * profile.age + (profile.sex === "male" ? 5 : -161);
  const maintenance = bmr * ACTIVITY_FACTORS[profile.activity];
  const goalCalories = maintenance + GOAL_ADJUSTMENT[profile.goal];
  const floor = Math.min(MIN_CALORIES[profile.sex], maintenance);
  const calories = Math.round(Math.max(goalCalories, floor) / 10) * 10;

  const protein = Math.round(profile.weight_lbs * PROTEIN_PER_LB[profile.goal]);
  const fat = Math.round((calories * 0.25) / 9);
  const carbs = Math.max(Math.round((calories - protein * 4 - fat * 9) / 4), 0);

  return {
    calories,
    protein,
    carbs,
    fat,
    maintenance: Math.round(maintenance / 10) * 10,
    hit_floor: goalCalories < floor,
  };
}
