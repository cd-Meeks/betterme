-- Details pulled from TMDB (movies), RAWG (games) and Open Library (books)
ALTER TABLE media_entries
  ADD COLUMN IF NOT EXISTS external_source VARCHAR(20) CHECK (external_source IN ('tmdb', 'rawg', 'openlibrary')),
  ADD COLUMN IF NOT EXISTS external_id VARCHAR(50),
  ADD COLUMN IF NOT EXISTS cover_url TEXT,
  ADD COLUMN IF NOT EXISTS release_year INTEGER,
  ADD COLUMN IF NOT EXISTS creator VARCHAR(255),
  ADD COLUMN IF NOT EXISTS genres VARCHAR(255);
