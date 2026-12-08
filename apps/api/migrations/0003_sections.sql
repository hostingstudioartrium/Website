-- Editable page sections. One row per section key (for example "home.hero").
-- Sections that were never edited have no row; the API returns their defaults from packages/shared.
CREATE TABLE IF NOT EXISTS page_sections (
  section_key TEXT PRIMARY KEY NOT NULL,
  data        TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);
