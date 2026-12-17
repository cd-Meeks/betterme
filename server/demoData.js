export const DEMO_USERNAME = "demo";

export const LIFTS = [
  [["Bench Press", 4, 8, 155], ["Incline Dumbbell Press", 3, 10, 50], ["Tricep Pushdown", 3, 12, 40]],
  [["Squat", 4, 6, 205], ["Romanian Deadlift", 3, 8, 155], ["Leg Press", 3, 12, 270], ["Incline Walk", "cardio", 15, "moderate"]],
  [["Pull-ups", 4, 8, 0], ["Barbell Row", 4, 8, 135], ["Bicep Curl", 3, 12, 30], ["Bike", "cardio", 20, "hard"]],
];

export const MEALS = [
  ["Oatmeal with banana", 380, 12, 68, 7], ["Eggs and toast", 450, 24, 30, 24], ["Turkey sandwich", 620, 38, 58, 22],
  ["Chicken rice bowl", 710, 48, 82, 16], ["Spaghetti", 780, 30, 110, 22], ["Protein shake", 220, 30, 12, 4],
  ["Burrito", 850, 36, 92, 34], ["Salad with chicken", 520, 42, 18, 30],
];

export const SLEEP_HOURS = [7.5, 6, 8, 5.5, 7, 6.5, 9, 7, 6, 8.5, 5, 7.5, 6.5, 8];

export const MOOD_NOTES = ["Good day at work", "Tired", null, "Great workout", null, "Finals stress", "Hung out with friends"];

export function pick(list, i) {
  return list[((i % list.length) + list.length) % list.length];
}

export function moodFromSleep(hours, dayNumber) {
  return Math.max(1, Math.min(5, Math.round((hours - 4) * 2) / 2 + (dayNumber % 3 === 0 ? 0.5 : 0)));
}
