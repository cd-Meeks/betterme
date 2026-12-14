import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useRequireUser } from "../hooks/useRequireUser";
import { api } from "../utils/api";

export default function Customization() {
  const user = useRequireUser();
  const [widgets, setWidgets] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    api("/api/widgets")
      .then((data) => {
        setWidgets(data.widgets);
        setError("");
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [user]);

  async function toggle(widget) {
    try {
      const { widget: saved } = await api(`/api/widgets/${widget.id}`, {
        method: "PUT",
        body: { enabled: !widget.enabled },
      });
      setWidgets((list) => list.map((w) => (w.id === saved.id ? { ...w, enabled: saved.enabled } : w)));
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  async function move(index, direction) {
    const other = index + direction;
    if (other < 0 || other >= widgets.length) return;
    const reordered = [...widgets];
    [reordered[index], reordered[other]] = [reordered[other], reordered[index]];
    const withPositions = reordered.map((w, i) => ({ ...w, position: i + 1 }));
    setWidgets(withPositions);
    try {
      await Promise.all(
        [withPositions[index], withPositions[other]].map((w) =>
          api(`/api/widgets/${w.id}`, { method: "PUT", body: { position: w.position } })
        )
      );
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  if (!user) return null;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Customize your dashboard</h1>
          <p className="muted">Turn widgets on or off and change their order. Changes save right away.</p>
        </div>
        <Link to="/" className="btn btn-primary">Done</Link>
      </div>
      {error && <p className="error-message">{error}</p>}
      {loading ? (
        <p className="muted">Loading...</p>
      ) : (
        <ul className="customize-list">
          {widgets.map((widget, index) => (
            <li key={widget.id} className={widget.enabled ? "" : "is-off"}>
              <div className="reorder">
                <button type="button" className="btn btn-small btn-ghost" onClick={() => move(index, -1)} disabled={index === 0} aria-label="Move up">↑</button>
                <button type="button" className="btn btn-small btn-ghost" onClick={() => move(index, 1)} disabled={index === widgets.length - 1} aria-label="Move down">↓</button>
              </div>
              <div className="grow">
                <strong>{widget.name}</strong>
                <small className="muted">{widget.description}</small>
              </div>
              <label className="switch">
                <input type="checkbox" checked={widget.enabled} onChange={() => toggle(widget)} />
                <span className="slider" />
              </label>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
