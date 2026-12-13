import { useEffect, useRef, useState } from "react";
import { api } from "../utils/api";
import { useDebounce } from "../hooks/useDebounce";
import { MediaCover } from "./MediaCover";

const SOURCE_NAMES = { movie: "TMDB", game: "RAWG", book: "Open Library" };

export function CatalogSearch({ type, value, onChange, onPick, open, setOpen }) {
  const query = useDebounce(value, 350);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [picking, setPicking] = useState(null);
  const blurTimer = useRef(null);

  useEffect(() => {
    if (!open || query.trim().length < 2) {
      setResults([]);
      setError("");
      return;
    }
    let cancelled = false;
    setLoading(true);
    api(`/api/catalog/search?type=${type}&q=${encodeURIComponent(query.trim())}`)
      .then((data) => {
        if (!cancelled) {
          setResults(data.results);
          setError("");
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setResults([]);
          setError(err.message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query, type, open]);

  async function pick(result) {
    setPicking(result.external_id);
    try {
      const { item } = await api(`/api/catalog/${result.source}/${result.external_id}`);
      onPick({ ...item, type });
      setOpen(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setPicking(null);
    }
  }

  const showDropdown = open && value.trim().length >= 2 && (loading || error || results.length > 0 || query === value);

  return (
    <div className="catalog-search">
      <input
        id="title"
        value={value}
        autoComplete="off"
        placeholder={`Search ${SOURCE_NAMES[type]} or type your own title`}
        onChange={(e) => {
          onChange(e.target.value);
          clearTimeout(blurTimer.current);
          setOpen(true);
        }}
        onFocus={() => {
          clearTimeout(blurTimer.current);
          setOpen(true);
        }}
        onBlur={() => {
          blurTimer.current = setTimeout(() => setOpen(false), 150);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
        required
      />
      {showDropdown && (
        <div className="catalog-results">
          {loading && results.length === 0 && <p className="catalog-note">Searching {SOURCE_NAMES[type]}...</p>}
          {error && <p className="catalog-note catalog-error">{error}</p>}
          {!loading && !error && results.length === 0 && (
            <p className="catalog-note">No matches. You can still save it with this title.</p>
          )}
          {results.map((result) => (
            <button
              type="button"
              key={`${result.source}-${result.external_id}`}
              className="catalog-result"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(result)}
              disabled={picking !== null}
            >
              <MediaCover url={result.cover_url} type={type} size="xs" />
              <span className="grow">
                <strong>{result.title}</strong>
                <small className="muted">
                  {[result.release_year, result.creator].filter(Boolean).join(" · ") || " "}
                </small>
              </span>
              {picking === result.external_id && <small className="muted">Loading...</small>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
