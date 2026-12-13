import { useEffect, useRef, useState } from "react";
import { api } from "../utils/api";
import { useDebounce } from "../hooks/useDebounce";

export function FoodSearch({ onPick }) {
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const blurTimer = useRef(null);
  const query = useDebounce(value, 400);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [picking, setPicking] = useState(null);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      setError("");
      return;
    }
    let cancelled = false;
    setLoading(true);
    api(`/api/foods/search?q=${encodeURIComponent(query.trim())}`)
      .then((data) => {
        if (!cancelled) {
          setResults(data.foods);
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
  }, [query]);

  async function pick(result) {
    setPicking(result.fdc_id);
    try {
      const { food } = await api(`/api/foods/${result.fdc_id}`);
      onPick(food);
      setValue("");
      setResults([]);
      setOpen(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setPicking(null);
    }
  }

  const showDropdown = open && value.trim().length >= 2;

  return (
    <div className="catalog-search">
      <input
        aria-label="Search for an ingredient"
        placeholder="Search ingredients, like chicken breast or white rice"
        value={value}
        autoComplete="off"
        onChange={(e) => {
          setValue(e.target.value);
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
          if (e.key === "Enter") e.preventDefault();
          if (e.key === "Escape") setOpen(false);
        }}
      />
      {showDropdown && (
        <div className="catalog-results">
          {loading && results.length === 0 && <p className="catalog-note">Searching USDA...</p>}
          {error && <p className="catalog-note catalog-error">{error}</p>}
          {!loading && !error && results.length === 0 && query === value && (
            <p className="catalog-note">No matches. Try fewer words, or add a custom ingredient.</p>
          )}
          {results.map((food) => (
            <button
              type="button"
              key={food.fdc_id}
              className="catalog-result"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(food)}
              disabled={picking !== null}
            >
              <span className="grow">
                <strong>{food.name}</strong>
                <small className="muted">
                  {food.brand ? `${food.brand} · ` : ""}
                  {food.data_type === "Branded" ? "Brand-name product" : "Generic food"}
                </small>
              </span>
              <small className="muted nowrap">
                {picking === food.fdc_id ? "Loading..." : `${Math.round(food.per_100g.calories)} cal / 100 g`}
              </small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
