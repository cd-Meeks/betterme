import { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { api } from "../utils/api";

export function DemoLogin() {
  const { setUser } = useAuth();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function tryDemo() {
    setLoading(true);
    try {
      const data = await api("/api/auth/login", {
        method: "POST",
        body: { username: "demo", password: "password123" },
      });
      setUser(data.user);
    } catch {
      setError("The demo account isn't set up yet. Run npm run seed to create it.");
      setLoading(false);
    }
  }

  return (
    <div className="demo-login">
      <span className="muted">Just looking around?</span>
      <button type="button" className="btn btn-ghost" onClick={tryDemo} disabled={loading}>
        {loading ? "Logging in..." : "Try the demo account"}
      </button>
      {error && <p className="error-message">{error}</p>}
    </div>
  );
}
