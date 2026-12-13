import { Link } from "react-router";

export function EmptyState({ icon, text, to, linkText }) {
  return (
    <div className="empty-widget">
      <span className="empty-icon" aria-hidden="true">{icon}</span>
      <p>{text}</p>
      {to && <Link to={to} className="btn btn-small btn-primary">{linkText}</Link>}
    </div>
  );
}
