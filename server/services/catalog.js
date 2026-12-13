const TIMEOUT_MS = 8000;
const CACHE_MS = 1000 * 60 * 30;
const cache = new Map();

export class CatalogError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
    this.isPublic = true;
  }
}

async function getJson(url, headers = {}) {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < CACHE_MS) {
    return hit.data;
  }
  let res;
  try {
    res = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch {
    throw new CatalogError("Couldn't reach the lookup service. Try again in a bit.");
  }
  if (res.status === 401 || res.status === 403) {
    throw new CatalogError("The API key was rejected. Check it in your .env file.", 503);
  }
  if (res.status === 404) {
    throw new CatalogError("That title wasn't found.", 404);
  }
  if (!res.ok) {
    throw new CatalogError(`The lookup service returned an error (${res.status}).`);
  }
  const data = await res.json();
  cache.set(url, { at: Date.now(), data });
  if (cache.size > 500) {
    cache.delete(cache.keys().next().value);
  }
  return data;
}

function yearOf(date) {
  const year = Number(String(date || "").slice(0, 4));
  return Number.isInteger(year) && year > 0 ? year : null;
}

function tmdbRequest(path, params = {}) {
  const key = process.env.TMDB_API_KEY;
  if (!key) {
    throw new CatalogError("Movie search needs TMDB_API_KEY in your .env file.", 503);
  }
  const url = new URL(`https://api.themoviedb.org/3${path}`);
  for (const [name, value] of Object.entries(params)) {
    url.searchParams.set(name, value);
  }
  const headers = { Accept: "application/json" };
  if (key.startsWith("eyJ")) {
    headers.Authorization = `Bearer ${key}`;
  } else {
    url.searchParams.set("api_key", key);
  }
  return getJson(url.toString(), headers);
}

function tmdbPoster(path, size = "w342") {
  return path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
}

function rawgRequest(path, params = {}) {
  const key = process.env.RAWG_API_KEY;
  if (!key) {
    throw new CatalogError("Game search needs RAWG_API_KEY in your .env file.", 503);
  }
  const url = new URL(`https://api.rawg.io/api${path}`);
  url.searchParams.set("key", key);
  for (const [name, value] of Object.entries(params)) {
    url.searchParams.set(name, value);
  }
  return getJson(url.toString());
}

function openLibraryRequest(params) {
  const contact = process.env.OPENLIBRARY_CONTACT || "no contact set";
  const url = new URL("https://openlibrary.org/search.json");
  for (const [name, value] of Object.entries(params)) {
    url.searchParams.set(name, value);
  }
  return getJson(url.toString(), { "User-Agent": `BetterMe/1.0 (${contact})` });
}

const BOOK_FIELDS = "key,title,author_name,first_publish_year,cover_i,number_of_pages_median,subject";

function bookFromDoc(doc) {
  return {
    source: "openlibrary",
    external_id: doc.key.replace("/works/", ""),
    title: doc.title,
    release_year: doc.first_publish_year || null,
    cover_url: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : null,
    creator: doc.author_name ? doc.author_name.slice(0, 2).join(", ") : null,
    genres: doc.subject ? doc.subject.slice(0, 3).join(", ") : null,
    length: doc.number_of_pages_median || null,
    length_unit: "pages",
  };
}

export async function search(type, query) {
  if (type === "movie") {
    const data = await tmdbRequest("/search/movie", { query, include_adult: "false" });
    return data.results.slice(0, 8).map((movie) => ({
      source: "tmdb",
      external_id: String(movie.id),
      title: movie.title,
      release_year: yearOf(movie.release_date),
      cover_url: tmdbPoster(movie.poster_path, "w92"),
    }));
  }
  if (type === "game") {
    const data = await rawgRequest("/games", { search: query, page_size: "8" });
    return data.results.map((game) => ({
      source: "rawg",
      external_id: String(game.id),
      title: game.name,
      release_year: yearOf(game.released),
      cover_url: game.background_image || null,
    }));
  }
  if (type === "book") {
    const data = await openLibraryRequest({ q: query, fields: BOOK_FIELDS, limit: "8" });
    return data.docs.map(bookFromDoc);
  }
  throw new CatalogError("Type must be book, movie or game.", 400);
}

export async function details(source, id) {
  if (source === "tmdb") {
    if (!/^\d+$/.test(id)) throw new CatalogError("That title wasn't found.", 404);
    const movie = await tmdbRequest(`/movie/${id}`, { append_to_response: "credits" });
    const directors = (movie.credits?.crew || []).filter((person) => person.job === "Director").map((person) => person.name);
    return {
      source,
      external_id: String(movie.id),
      title: movie.title,
      release_year: yearOf(movie.release_date),
      cover_url: tmdbPoster(movie.poster_path),
      creator: directors.slice(0, 2).join(", ") || null,
      genres: movie.genres.slice(0, 3).map((genre) => genre.name).join(", ") || null,
      length: movie.runtime || null,
      length_unit: "minutes",
    };
  }
  if (source === "rawg") {
    if (!/^\d+$/.test(id)) throw new CatalogError("That title wasn't found.", 404);
    const game = await rawgRequest(`/games/${id}`);
    return {
      source,
      external_id: String(game.id),
      title: game.name,
      release_year: yearOf(game.released),
      cover_url: game.background_image || null,
      creator: (game.developers || []).slice(0, 2).map((dev) => dev.name).join(", ") || null,
      genres: (game.genres || []).slice(0, 3).map((genre) => genre.name).join(", ") || null,
      length: game.playtime ? game.playtime * 60 : null,
      length_unit: "minutes",
    };
  }
  if (source === "openlibrary") {
    if (!/^OL\d+W$/.test(id)) throw new CatalogError("That title wasn't found.", 404);
    const data = await openLibraryRequest({ q: `key:/works/${id}`, fields: BOOK_FIELDS, limit: "1" });
    if (!data.docs.length) throw new CatalogError("That title wasn't found.", 404);
    const book = bookFromDoc(data.docs[0]);
    if (book.cover_url) book.cover_url = book.cover_url.replace("-M.jpg", "-L.jpg");
    return book;
  }
  throw new CatalogError("Unknown source.", 400);
}
