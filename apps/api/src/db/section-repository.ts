import type { Database } from "../types";
type SectionRow = {
  section_key: string;
  data: string;
  updated_at: string;
};

export async function listSections(db: Database): Promise<Map<string, Record<string, unknown>>> {
  const result = await db.prepare("SELECT section_key, data, updated_at FROM page_sections").all<SectionRow>();
  return new Map(
    result.results.map((row) => [row.section_key, JSON.parse(row.data) as Record<string, unknown>]),
  );
}

export async function findSection(db: Database, key: string): Promise<Record<string, unknown> | undefined> {
  const row = await db
    .prepare("SELECT section_key, data, updated_at FROM page_sections WHERE section_key = ?")
    .bind(key)
    .first<SectionRow>();
  return row ? (JSON.parse(row.data) as Record<string, unknown>) : undefined;
}

export async function upsertSection(
  db: Database,
  section: { key: string; data: Record<string, unknown>; updatedAt: string },
): Promise<void> {
  await db
    .prepare(
      "INSERT INTO page_sections (section_key, data, updated_at) VALUES (?, ?, ?) " +
        "ON CONFLICT (section_key) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at",
    )
    .bind(section.key, JSON.stringify(section.data), section.updatedAt)
    .run();
}
