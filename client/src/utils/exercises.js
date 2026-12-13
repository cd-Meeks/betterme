export const EMPTY_EXERCISE = { kind: "strength", name: "", sets: "", reps: "", weight: "", duration_min: "", intensity: "moderate" };

export const INTENSITIES = [
  { value: "light", label: "Light" },
  { value: "moderate", label: "Moderate" },
  { value: "hard", label: "Hard" },
];

const toNumber = (value) => (value === "" || value === null || value === undefined ? null : Number(value));

export function exercisePayload(ex) {
  if (ex.kind === "cardio") {
    return { kind: "cardio", name: ex.name, duration_min: toNumber(ex.duration_min), intensity: ex.intensity };
  }
  return { kind: "strength", name: ex.name, sets: toNumber(ex.sets), reps: toNumber(ex.reps), weight: toNumber(ex.weight) };
}

export function exerciseSummary(ex) {
  if (ex.kind === "cardio") {
    const intensity = INTENSITIES.find((i) => i.value === ex.intensity)?.label ?? "";
    return `${ex.duration_min} min · ${intensity}`;
  }
  const parts = [];
  if (ex.sets !== null && ex.reps !== null) parts.push(`${ex.sets} × ${ex.reps}`);
  else if (ex.sets !== null) parts.push(`${ex.sets} sets`);
  else if (ex.reps !== null) parts.push(`${ex.reps} reps`);
  if (ex.weight !== null && ex.weight > 0) parts.push(`${ex.weight} lbs`);
  return parts.join(" · ") || "No details";
}
