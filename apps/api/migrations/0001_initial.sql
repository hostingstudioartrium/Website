-- Initial D1 schema for ARTRIUM.
-- Content tables (projects, pages, media) are added in later migrations once the content model is approved.

CREATE TABLE IF NOT EXISTS app_meta (
  key   TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);

INSERT OR REPLACE INTO app_meta (key, value) VALUES ('schema_version', '1');
