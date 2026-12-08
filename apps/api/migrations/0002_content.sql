-- CMS content tables.

-- One row per content entry. `data` holds JSON validated by packages/shared (collectionDataSchemas).
CREATE TABLE IF NOT EXISTS content_entries (
  id         TEXT PRIMARY KEY NOT NULL,
  collection TEXT NOT NULL CHECK (collection IN ('projects', 'settings')),
  slug       TEXT NOT NULL,
  status     TEXT NOT NULL CHECK (status IN ('draft', 'published')),
  data       TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (collection, slug)
);

CREATE INDEX IF NOT EXISTS idx_content_entries_collection_status
  ON content_entries (collection, status);

-- Metadata for objects stored in R2. The R2 object key is the public file name.
CREATE TABLE IF NOT EXISTS media (
  id           TEXT PRIMARY KEY NOT NULL,
  key          TEXT NOT NULL UNIQUE,
  filename     TEXT NOT NULL,
  content_type TEXT NOT NULL,
  size         INTEGER NOT NULL,
  created_at   TEXT NOT NULL
);
