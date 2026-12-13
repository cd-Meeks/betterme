import { useState } from "react";

export function ConfirmDelete({ onConfirm, label = "Delete" }) {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <button type="button" className="btn btn-small btn-ghost-danger" onClick={() => setAsking(true)}>
        {label}
      </button>
    );
  }

  return (
    <span className="confirm">
      Sure?
      <button type="button" className="btn btn-small btn-danger" onClick={onConfirm}>Yes</button>
      <button type="button" className="btn btn-small btn-ghost" onClick={() => setAsking(false)}>No</button>
    </span>
  );
}
