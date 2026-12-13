import { useState } from "react";
import { useRequireUser } from "../hooks/useRequireUser";
import { useFetch } from "../hooks/useFetch";
import { PageStatus } from "../components/PageStatus";
import { ConfirmDelete } from "../components/ConfirmDelete";
import { LineChart } from "../components/LineChart";
import { api } from "../utils/api";
import { today, formatDate } from "../utils/dates";

const EMPTY = { sleep_date: today(), hours: "", quality: 3 };
const QUALITY = ["", "Awful", "Poor", "Okay", "Good", "Great"];

export default function SleepPage() {
  const user = useRequireUser();
  const { data, error, loading, reload } = useFetch(user && "/api/sleep");
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    const body = { ...form, hours: Number(form.hours), quality: Number(form.quality) };
    try {
      if (editingId) {
        await api(`/api/sleep/${editingId}`, { method: "PUT", body });
      } else {
        await api("/api/sleep", { method: "POST", body });
      }
      setForm(EMPTY);
      setEditingId(null);
      setFormError("");
      reload();
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function remove(id) {
    await api(`/api/sleep/${id}`, { method: "DELETE" });
    reload();
  }

  if (!user) return null;

  const nights = data?.sleep || [];
  const recent = nights.slice(0, 30).reverse();

  return (
    <div>
      <div className="page-header">
        <h1>😴 Sleep</h1>
      </div>

      <div className="two-col">
        <form className="card form-card" onSubmit={handleSubmit}>
          <h2>{editingId ? "Edit night" : "Log last night"}</h2>
          {formError && <p className="error-message">{formError}</p>}
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="sleep_date">Night of</label>
              <input id="sleep_date" type="date" max={today()} value={form.sleep_date} onChange={(e) => setForm({ ...form, sleep_date: e.target.value })} required />
            </div>
            <div className="form-group">
              <label htmlFor="hours">Hours slept</label>
              <input id="hours" type="number" min="0" max="24" step="0.5" value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} required />
            </div>
            <div className="form-group span-2">
              <label htmlFor="quality">Quality: {QUALITY[form.quality]}</label>
              <input id="quality" type="range" min="1" max="5" value={form.quality} onChange={(e) => setForm({ ...form, quality: Number(e.target.value) })} />
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary">{editingId ? "Save changes" : "Add"}</button>
            {editingId && <button type="button" className="btn btn-ghost" onClick={() => { setEditingId(null); setForm(EMPTY); }}>Cancel</button>}
          </div>
        </form>
        <section className="card">
          <h2>Hours, last 30 nights</h2>
          <LineChart unit=" hrs" points={recent.map((n) => ({ label: n.sleep_date, value: n.hours }))} />
        </section>
      </div>

      <h2>History</h2>
      <PageStatus loading={loading && !data} error={error} />
      {data && nights.length === 0 && <p className="muted">No nights logged yet.</p>}
      <ul className="entry-list">
        {nights.map((n) => (
          <li key={n.id} className="card entry">
            <div className="grow">
              <strong>{formatDate(n.sleep_date)}</strong>
              <small className="muted">Quality: {QUALITY[n.quality]} ({n.quality}/5)</small>
            </div>
            <span className="pill">{n.hours} hrs</span>
            <div className="entry-actions">
              <button
                type="button"
                className="btn btn-small btn-ghost"
                onClick={() => {
                  setEditingId(n.id);
                  setForm({ sleep_date: n.sleep_date, hours: n.hours, quality: n.quality });
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                Edit
              </button>
              <ConfirmDelete onConfirm={() => remove(n.id)} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
