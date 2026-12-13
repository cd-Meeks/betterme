import { Link } from "react-router";

export default function NotFound() {
  return (
    <div className="empty-state">
      <h1>Page not found</h1>
      <Link to="/" className="btn btn-primary">Back to dashboard</Link>
    </div>
  );
}
