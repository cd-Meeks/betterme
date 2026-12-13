import { INTENSITIES } from "../utils/exercises";

export function ExerciseInputs({ value, onChange, autoFocus }) {
  function set(field, fieldValue) {
    onChange({ ...value, [field]: fieldValue });
  }

  return (
    <>
      <div className="kind-toggle" role="group" aria-label="Exercise type">
        {["strength", "cardio"].map((kind) => (
          <button
            key={kind}
            type="button"
            className={value.kind === kind ? "active" : ""}
            onClick={() => set("kind", kind)}
          >
            {kind === "strength" ? "Strength" : "Cardio"}
          </button>
        ))}
      </div>
      <input
        aria-label="Exercise name"
        placeholder={value.kind === "cardio" ? "Treadmill run" : "Bench Press"}
        value={value.name}
        autoFocus={autoFocus}
        onChange={(e) => set("name", e.target.value)}
      />
      {value.kind === "strength" ? (
        <>
          <input aria-label="Sets" type="number" min="0" placeholder="Sets" value={value.sets ?? ""} onChange={(e) => set("sets", e.target.value)} />
          <input aria-label="Reps" type="number" min="0" placeholder="Reps" value={value.reps ?? ""} onChange={(e) => set("reps", e.target.value)} />
          <input aria-label="Weight in pounds" type="number" min="0" step="0.5" placeholder="Weight (lbs)" value={value.weight ?? ""} onChange={(e) => set("weight", e.target.value)} />
        </>
      ) : (
        <>
          <input aria-label="Minutes" type="number" min="1" placeholder="Minutes" value={value.duration_min ?? ""} onChange={(e) => set("duration_min", e.target.value)} required={value.name.trim() !== ""} />
          <select aria-label="Intensity" className="span-cols-2" value={value.intensity ?? "moderate"} onChange={(e) => set("intensity", e.target.value)}>
            {INTENSITIES.map((i) => (
              <option key={i.value} value={i.value}>{i.label} intensity</option>
            ))}
          </select>
        </>
      )}
    </>
  );
}
