import { useState } from "react";
import { useRequireUser } from "../hooks/useRequireUser";
import { useFetch } from "../hooks/useFetch";
import { PageStatus } from "../components/PageStatus";
import { ConfirmDelete } from "../components/ConfirmDelete";
import { StarRating } from "../components/StarRating";
import { LineChart } from "../components/LineChart";
import { api } from "../utils/api";
import { today, formatDate } from "../utils/dates";

export default function MoodPage() {
  const user = useRequireUser();
  const { data, error, loading, reload } = useFetch(user && "/api/moods");
  const [date, setDate] = useState(today());
  const [rating, setRating] = useState(0);
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState("");

  const moods = data?.moods || [];
  const existing = moods.find((m) => m.logged_on === date);

  function pickDate(value) {
    setDate(value);
    const match = moods.find((m) => m.logged_on === value);
    setRating(match ? match.rating : 0);
    setNote(match?.note || "");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!rating) {
      setFormError("Pick a rating first.");
      return;
    }
    const body = { logged_on: date, rating, note };
    try {
      if (existing) {
        await api(`/api/moods/${existing.id}`, { method: "PUT", body });
      } else {
        await api("/api/moods", { method: "POST", body });
      }
      setFormError("");
      await reload();
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function remove(id) {
    await api(`/api/moods/${id}`, { method: "DELETE" });
    if (existing?.id === id) {
      setRating(0);
      setNote("");
    }
    reload();
  }

  if (!user) return null;

  const recent = moods.slice(0, 30).reverse();

  return (
    <div>
      <div className="page-header">
        <h1>🙂 Mood</h1>
      </div>

      <div className="two-col">
        <form className="card form-card" onSubmit={handleSubmit}>
          <h2>{existing ? "Update your rating" : "Rate your day"}</h2>
          <p className="muted">One rating per day, half stars allowed.</p>
          {formError && <p className="error-message">{formError}</p>}
          <div className="form-group">
            <label htmlFor="mood-date">Day</label>
            <input id="mood-date" type="date" max={today()} value={date} onChange={(e) => pickDate(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Rating</label>
            <StarRating value={rating} onChange={setRating} size="lg" />
          </div>
          <div className="form-group">
            <label htmlFor="note">Note (optional)</label>
            <textarea id="note" rows="2" value={note} onChange={(e) => setNote(e.target.value)} placeholder="What made today good or bad?" />
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary">{existing ? "Save changes" : "Save rating"}</button>
          </div>
        </form>
        <section className="card">
          <h2>Last 30 days</h2>
          <LineChart unit="★" points={recent.map((m) => ({ label: m.logged_on, value: m.rating }))} />
        </section>
      </div>

      <h2>History</h2>
      <PageStatus loading={loading && !data} error={error} />
      {data && moods.length === 0 && <p className="muted">No ratings yet.</p>}
      <ul className="entry-list">
        {moods.map((m) => (
          <li key={m.id} className="card entry">
            <div className="grow">
              <strong>{formatDate(m.logged_on)}</strong>
              {m.note && <small className="muted">{m.note}</small>}
            </div>
            <StarRating value={m.rating} />
            <div className="entry-actions">
              <button type="button" className="btn btn-small btn-ghost" onClick={() => { pickDate(m.logged_on); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                Edit
              </button>
              <ConfirmDelete onConfirm={() => remove(m.id)} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
