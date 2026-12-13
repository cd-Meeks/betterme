import { useEffect, useRef, useState } from "react";
import { api } from "../utils/api";
import { WIDGETS } from "./widgets";

export function AddWidgetMenu({ onAdded }) {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(null);
  const [error, setError] = useState("");
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    api("/api/widgets")
      .then((data) => setHidden(data.widgets.filter((w) => !w.enabled)))
      .catch((err) => setError(err.message));
    function close(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false);
    }
    function escape(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  async function add(widget) {
    try {
      await api(`/api/widgets/${widget.id}`, { method: "PUT", body: { enabled: true, position: 1000 } });
      setHidden((list) => list.filter((w) => w.id !== widget.id));
      setOpen(false);
      onAdded();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="add-widget" ref={menuRef}>
      <button type="button" className="btn btn-ghost add-widget-button" onClick={() => setOpen(!open)} aria-expanded={open}>
        + Add widget
      </button>
      {open && (
        <div className="add-widget-menu" role="menu">
          {error && <p className="error-message">{error}</p>}
          {!hidden && !error && <p className="muted">Loading...</p>}
          {hidden && hidden.length === 0 && <p className="muted">Every widget is already on your dashboard.</p>}
          {hidden && hidden.map((widget) => (
            <button key={widget.id} type="button" role="menuitem" className={`add-widget-item widget-${widget.key}`} onClick={() => add(widget)}>
              <span className="widget-icon" aria-hidden="true">{WIDGETS[widget.key]?.icon}</span>
              <span className="grow">
                <strong>{widget.name}</strong>
                <small className="muted">{widget.description}</small>
              </span>
              <span className="add-plus">+</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
