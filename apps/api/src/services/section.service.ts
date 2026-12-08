import {
  defaultSectionData,
  isSectionKey,
  sectionKeysForPage,
  sectionSchema,
  sectionDefinitions,
  type Field,
  type PageId,
  type SectionKey,
} from "@artrium/shared";
import { AppError } from "../errors";
import { findSection, upsertSection, listSections } from "../db/section-repository";
import type { Database } from "../types";

/**
 * Stored data for a section, merged over its defaults so every field always exists. A field added to a section after
 * it was saved gets its default value, and so does a field added to the items of a list.
 */
function resolve(key: SectionKey, stored: Record<string, unknown> | undefined): Record<string, unknown> {
  const defaults = defaultSectionData(key);
  if (!stored) return defaults;

  const fields: Record<string, Field> = sectionDefinitions[key].fields;
  const result: Record<string, unknown> = { ...defaults, ...stored };
  for (const [name, field] of Object.entries(fields)) {
    const value = result[name];
    if (field.kind !== "list" || !Array.isArray(value)) continue;
    result[name] = value.map((item: unknown, index) => {
      if (typeof item !== "object" || item === null) return item;
      // A missing item field takes the default of the matching default item, or else the field's own default.
      const defaultItem = (field.default[index] ?? {}) as Record<string, unknown>;
      const filled: Record<string, unknown> = {};
      for (const [itemName, itemField] of Object.entries(field.fields)) {
        filled[itemName] = defaultItem[itemName] ?? itemField.default;
      }
      return { ...filled, ...(item as Record<string, unknown>) };
    });
  }
  return result;
}

/** Every section of a page, keyed by section key. Used by the website at build time. */
export async function getPageSections(db: Database, page: PageId): Promise<Record<string, Record<string, unknown>>> {
  const stored = await listSections(db);
  const result: Record<string, Record<string, unknown>> = {};
  for (const key of sectionKeysForPage(page)) {
    result[key] = resolve(key, stored.get(key));
  }
  return result;
}

/** Every section in the site, with its page, label and current data. Used by the admin. */
export async function getAllSections(db: Database) {
  const stored = await listSections(db);
  return Object.keys(sectionDefinitions).map((key) => {
    const sectionKey = key as SectionKey;
    const definition = sectionDefinitions[sectionKey];
    return {
      key: sectionKey,
      page: definition.page,
      label: definition.label,
      data: resolve(sectionKey, stored.get(sectionKey)),
    };
  });
}

export async function saveSection(db: Database, key: string, body: unknown) {
  if (!isSectionKey(key)) throw new AppError(404, "NOT_FOUND", "Unknown section.");

  const input = (body ?? {}) as { data?: unknown };
  const data = sectionSchema(key).parse(input.data) as Record<string, unknown>;

  await upsertSection(db, { key, data, updatedAt: new Date().toISOString() });
  return { key, page: sectionDefinitions[key].page, label: sectionDefinitions[key].label, data };
}

export async function getSectionForKey(db: Database, key: string) {
  if (!isSectionKey(key)) throw new AppError(404, "NOT_FOUND", "Unknown section.");
  const stored = await findSection(db, key);
  return resolve(key, stored);
}
