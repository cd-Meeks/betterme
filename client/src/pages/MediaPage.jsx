import { useState } from "react";
import { useRequireUser } from "../hooks/useRequireUser";
import { useFetch } from "../hooks/useFetch";
import { PageStatus } from "../components/PageStatus";
import { StarRating } from "../components/StarRating";
import { ConfirmDelete } from "../components/ConfirmDelete";
import { CatalogSearch } from "../components/CatalogSearch";
import { MediaCover } from "../components/MediaCover";
import { api } from "../utils/api";
import { today, formatDate, formatMinutes } from "../utils/dates";

const NO_LINK = { external_source: null, external_id: null, cover_url: null, release_year: null, creator: null, genres: null };
const EMPTY = { type: "movie", title: "", status: "finished", rating: 0, notes: "", completion_date: today(), time_spent: "", ...NO_LINK };
const SOURCE_NAMES = { tmdb: "TMDB", rawg: "RAWG", openlibrary: "Open Library" };
const FILTERS = [
  { value: "", label: "All" },
  { value: "book", label: "Books" },
  { value: "movie", label: "Movies" },
  { value: "game", label: "Games" },
];

export default function MediaPage() {
  const user = useRequireUser();
  const [filter, setFilter] = useState("");
  const { data, error, loading, reload } = useFetch(user && `/api/media${filter ? `?type=${filter}` : ""}`);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [pickedLength, setPickedLength] = useState(null);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function pickFromCatalog(item) {
    setForm((f) => ({
      ...f,
      title: item.title,
      external_source: item.source,
      external_id: item.external_id,
      cover_url: item.cover_url,
      release_year: item.release_year,
      creator: item.creator,
      genres: item.genres,
      time_spent: f.time_spent === "" && item.type === "movie" && item.length ? item.length : f.time_spent,
    }));
    setPickedLength(item.length ? `${item.length} ${item.length_unit}` : null);
  }

  function unlink() {
    setForm((f) => ({ ...f, ...NO_LINK }));
    setPickedLength(null);
  }

  function startEdit(item) {
    setEditingId(item.id);
    setPickedLength(null);
    setForm({
      type: item.type,
      title: item.title,
      status: item.status,
      rating: item.rating || 0,
      notes: item.notes || "",
      completion_date: item.completion_date || today(),
      time_spent: item.time_spent ?? "",
      external_source: item.external_source,
      external_id: item.external_id,
      cover_url: item.cover_url,
      release_year: item.release_year,
      creator: item.creator,
      genres: item.genres,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function reset() {
    setEditingId(null);
    setForm(EMPTY);
    setFormError("");
    setPickedLength(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const body = {
      ...form,
      rating: form.rating || null,
      completion_date: form.status === "finished" ? form.completion_date : null,
      time_spent: form.time_spent === "" ? null : Number(form.time_spent),
    };
    try {
      if (editingId) {
        await api(`/api/media/${editingId}`, { method: "PUT", body });
      } else {
        await api("/api/media", { method: "POST", body });
      }
      reset();
      reload();
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function remove(id) {
    await api(`/api/media/${id}`, { method: "DELETE" });
    if (editingId === id) reset();
    reload();
  }

  if (!user) return null;

  return (
    <div>
      <div className="page-header">
        <h1>🎞️ Media</h1>
      </div>

      <form className="card form-card" onSubmit={handleSubmit}>
        <h2>{editingId ? "Edit entry" : "Log something"}</h2>
        {formError && <p className="error-message">{formError}</p>}
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="type">Type</label>
            <select id="type" value={form.type} onChange={(e) => setForm((f) => ({ ...f, ...NO_LINK, type: e.target.value }))}>
              <option value="book">Book</option>
              <option value="movie">Movie</option>
              <option value="game">Game</option>
            </select>
          </div>
          <div className="form-group span-2">
            <label htmlFor="title">Title</label>
            <CatalogSearch
              type={form.type}
              value={form.title}
              open={searchOpen}
              setOpen={setSearchOpen}
              onChange={(value) => update("title", value)}
              onPick={pickFromCatalog}
            />
          </div>
          {form.external_source && (
            <div className="linked-card span-3">
              <MediaCover url={form.cover_url} type={form.type} size="md" />
              <div className="grow">
                <strong>{form.title}{form.release_year ? ` (${form.release_year})` : ""}</strong>
                {form.creator && <small>{form.type === "book" ? "by" : form.type === "movie" ? "Directed by" : "Developed by"} {form.creator}</small>}
                {form.genres && <small className="muted">{form.genres}</small>}
                {pickedLength && <small className="muted">{form.type === "game" ? `Average playtime: ${pickedLength}` : pickedLength}</small>}
                <small className="muted">Linked to {SOURCE_NAMES[form.external_source]}</small>
              </div>
              <button type="button" className="btn btn-small btn-ghost" onClick={unlink}>Unlink</button>
            </div>
          )}
          <div className="form-group">
            <label htmlFor="status">Status</label>
            <select id="status" value={form.status} onChange={(e) => update("status", e.target.value)}>
              <option value="in_progress">In progress</option>
              <option value="finished">Finished</option>
            </select>
          </div>
          {form.status === "finished" && (
            <div className="form-group">
              <label htmlFor="completion_date">Finished on</label>
              <input id="completion_date" type="date" max={today()} value={form.completion_date} onChange={(e) => update("completion_date", e.target.value)} />
            </div>
          )}
          <div className="form-group">
            <label htmlFor="time_spent">Time spent (min)</label>
            <input id="time_spent" type="number" min="0" value={form.time_spent} onChange={(e) => update("time_spent", e.target.value)} />
          </div>
          <div className="form-group">
            <label>Rating</label>
            <StarRating value={form.rating} onChange={(value) => update("rating", value)} />
          </div>
          <div className="form-group span-3">
            <label htmlFor="notes">Notes</label>
            <textarea id="notes" rows="2" value={form.notes} onChange={(e) => update("notes", e.target.value)} />
          </div>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary">{editingId ? "Save changes" : "Add"}</button>
          {editingId && <button type="button" className="btn btn-ghost" onClick={reset}>Cancel</button>}
          {form.rating > 0 && <button type="button" className="btn btn-ghost" onClick={() => update("rating", 0)}>Clear rating</button>}
        </div>
      </form>

      <div className="tabs">
        {FILTERS.map((f) => (
          <button key={f.value} type="button" className={`tab ${filter === f.value ? "active" : ""}`} onClick={() => setFilter(f.value)}>
            {f.label}
          </button>
        ))}
      </div>

      <PageStatus loading={loading && !data} error={error} />
      {data && data.media.length === 0 && <p className="muted">Nothing here yet.</p>}
      {data && (
        <ul className="entry-list">
          {data.media.map((item) => (
            <li key={item.id} className="card entry">
              <MediaCover url={item.cover_url} type={item.type} size="md" />
              <div className="grow">
                <strong>{item.title}{item.release_year ? <span className="muted year"> {item.release_year}</span> : null}</strong>
                {(item.creator || item.genres) && (
                  <small className="muted">{[item.creator, item.genres].filter(Boolean).join(" · ")}</small>
                )}
                <small className="muted">
                  {item.status === "finished" ? `Finished ${formatDate(item.completion_date)}` : "In progress"}
                  {item.time_spent ? ` · ${formatMinutes(item.time_spent)}` : ""}
                </small>
                {item.notes && <p className="entry-notes">{item.notes}</p>}
              </div>
              {item.rating && <StarRating value={item.rating} />}
              <div className="entry-actions">
                <button type="button" className="btn btn-small btn-ghost" onClick={() => startEdit(item)}>Edit</button>
                <ConfirmDelete onConfirm={() => remove(item.id)} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
