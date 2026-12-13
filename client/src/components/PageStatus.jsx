export function PageStatus({ loading, error }) {
  if (loading) return <p className="muted">Loading...</p>;
  if (error) return <p className="error-message">{error}</p>;
  return null;
}
