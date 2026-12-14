import {
  contentListSchema,
  defaultSectionData,
  pageIds,
  projectDataSchema,
  sectionKeysForPage,
  sectionPageResponseSchema,
  settingsDataSchema,
  type PageId,
  type SectionData,
  type SectionKey,
  type SettingsData,
} from "@artrium/shared";
import { mediaUrl } from "@/lib/media";

/*
 * Content comes from the API at build time. The site is a static export, so pages are
 * rendered once with the content available at that moment. If the API cannot be reached,
 * each section falls back to its default copy from packages/shared, so the build still succeeds.
 *
 * CONTENT_API_URL: origin of the API used during the build.
 *   Local development: http://127.0.0.1:8787 (default).
 *   Production: the public origin that serves /api, set in the build environment.
 */
const API_URL = process.env.CONTENT_API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8787";

export type PageSections = Record<string, Record<string, unknown>>;

// Render's free server can be asleep when the build starts, so try again for a few minutes before giving up.
const ATTEMPTS = 8;
const WAIT_MS = 10_000;

async function fetchJson(path: string): Promise<unknown> {
  let reason = "unknown error";
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      // force-cache: fetch once per build. A static export cannot use dynamic (no-store) fetches.
      const response = await fetch(`${API_URL}${path}`, { cache: "force-cache", signal: AbortSignal.timeout(30_000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      reason = error instanceof Error ? error.message : "unknown error";
      if (attempt < ATTEMPTS) await new Promise((resolve) => setTimeout(resolve, WAIT_MS));
    }
  }

  // In a production build, stop rather than publish placeholder copy: the last good site stays live.
  if (process.env.NODE_ENV === "production") {
    throw new Error(`Content unavailable at ${path} (${reason}). The build was stopped so placeholder copy is not published.`);
  }
  console.warn(`[content] ${path} unavailable (${reason}); using default copy.`);
  return null;
}

/** Every section of one page, keyed by section key. Falls back to defaults. */
export async function getPageSections(page: PageId): Promise<PageSections> {
  const parsed = sectionPageResponseSchema.safeParse(await fetchJson(`/api/content/sections/${page}`));
  if (parsed.success) return parsed.data.sections;

  return Object.fromEntries(sectionKeysForPage(page).map((key) => [key, defaultSectionData(key)]));
}

/** Typed access to one section of a page. */
export function section<K extends SectionKey>(sections: PageSections, key: K): SectionData<K> {
  return sections[key] as unknown as SectionData<K>;
}

const defaultSettings: SettingsData = {
  studioEmail: "hello@artrium.studio",
  studioPhone: "+91 98765 43210",
  studioAddress: "The Creative Block, Studio 04, Lavelle Road, Bengaluru, India",
  footerNote: "",
};

export async function getSettings(): Promise<SettingsData> {
  const parsed = contentListSchema.safeParse(await fetchJson("/api/content/settings"));
  const entry = parsed.success ? parsed.data.items[0] : undefined;
  const settings = entry ? settingsDataSchema.safeParse(entry.data) : null;
  return settings?.success ? settings.data : defaultSettings;
}

export type Project = {
  id: string;
  title: string;
  slug: string;
  category: string;
  summary: string;
  imageKey: string | null;
};

export async function getPublishedProjects(): Promise<Project[]> {
  const parsed = contentListSchema.safeParse(await fetchJson("/api/content/projects"));
  if (!parsed.success) return [];

  return parsed.data.items.flatMap((item) => {
    const data = projectDataSchema.safeParse(item.data);
    return data.success ? [{ id: item.id, ...data.data }] : [];
  });
}


/** Every image key that appears in the content (IDs like "1b2c….jpg"). */
const IMAGE_KEY = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:jpg|png|webp|gif)/g;

/** The address of every image the site uses, found in the content, so the browser can load them in the background. */
export async function getAllImageUrls(): Promise<string[]> {
  const texts: string[] = [];
  for (const page of pageIds) texts.push(JSON.stringify(await fetchJson(`/api/content/sections/${page}`)));
  texts.push(JSON.stringify(await fetchJson("/api/content/projects")));

  const keys = new Set(texts.join("\n").match(IMAGE_KEY) ?? []);
  return [...keys].map((key) => mediaUrl(key)).filter((url): url is string => url !== null);
}
