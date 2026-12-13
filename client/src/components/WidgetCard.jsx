import { Link } from "react-router";

export function WidgetCard({ widgetKey, title, icon, to, fit, onRemove, dragging, dragHandlers, onArm, children }) {
  return (
    <section className={`widget widget-${widgetKey} ${dragging ? "is-dragging" : ""}`} {...dragHandlers}>
      <header className="widget-header">
        <span
          className="drag-handle"
          title="Drag to move"
          aria-label={`Drag to move ${title}`}
          onMouseDown={onArm}
          onTouchStart={onArm}
        >
          ⠿
        </span>
        <h3>
          <span className="widget-icon" aria-hidden="true">{icon}</span>
          {title}
        </h3>
        {to && <Link to={to} className="widget-link">Open →</Link>}
        <button type="button" className="widget-remove" onClick={onRemove} title={`Remove ${title}`} aria-label={`Remove ${title}`}>
          ✕
        </button>
      </header>
      <div className={`widget-body ${fit ? "widget-fit" : ""}`}>{children}</div>
    </section>
  );
}
