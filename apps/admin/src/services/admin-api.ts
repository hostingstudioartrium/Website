import {
  adminSectionSchema,
  adminSectionsResponseSchema,
  apiErrorSchema,
  contentEntrySchema,
  contentListSchema,
  directUploadResponseSchema,
  googleFontsResponseSchema,
  type GoogleFont,
  mediaSchema,
  publishStatusSchema,
  type AdminSection,
  type CollectionName,
  type ContentEntry,
  type EntryInput,
  type Media,
  type PublishStatus,
} from "@artrium/shared";

// Only the public API base URL is read here. Never add secrets to frontend code.
const baseUrl = import.meta.env.VITE_API_BASE_URL ?? "";

async function request(path: string, init: RequestInit = {}): Promise<unknown> {
  const isForm = init.body instanceof FormData;
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: isForm ? init.headers : { "Content-Type": "application/json", ...init.headers },
  });

  // The server answers 401 when the sign-in has ended: tell the App to show the sign-in screen.
  if (response.status === 401) window.dispatchEvent(new Event("admin-signed-out"));
  if (response.status === 204) return null;

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const parsed = apiErrorSchema.safeParse(body);
    throw new Error(parsed.success ? parsed.data.error.message : `Request failed with HTTP ${response.status}`);
  }
  return body;
}

export async function listEntries(collection: CollectionName): Promise<ContentEntry[]> {
  return contentListSchema.parse(await request(`/api/admin/content/${collection}`)).items;
}

export async function createEntry(collection: CollectionName, input: EntryInput): Promise<ContentEntry> {
  return contentEntrySchema.parse(
    await request(`/api/admin/content/${collection}`, { method: "POST", body: JSON.stringify(input) }),
  );
}

export async function updateEntry(collection: CollectionName, id: string, input: EntryInput): Promise<ContentEntry> {
  return contentEntrySchema.parse(
    await request(`/api/admin/content/${collection}/${id}`, { method: "PUT", body: JSON.stringify(input) }),
  );
}

export async function deleteEntry(collection: CollectionName, id: string): Promise<void> {
  await request(`/api/admin/content/${collection}/${id}`, { method: "DELETE" });
}

export async function listSections(): Promise<AdminSection[]> {
  return adminSectionsResponseSchema.parse(await request("/api/admin/sections")).sections;
}

export async function saveSection(key: string, data: Record<string, unknown>): Promise<AdminSection> {
  return adminSectionSchema.parse(
    await request(`/api/admin/sections/${key}`, { method: "PUT", body: JSON.stringify({ data }) }),
  );
}

/**
 * Every file goes straight from the browser to Cloudinary when the server uses Cloudinary: the server only checks the file
 * and signs the upload. So the photos never pass through the server (its traffic is limited on Render and Vercel). Where
 * the server keeps files itself (this computer's disk), it answers without a form, and the file is sent through the server.
 */
export async function uploadMedia(file: File): Promise<Media> {
  const { direct } = directUploadResponseSchema.parse(
    await request("/api/admin/media/direct", {
      method: "POST",
      body: JSON.stringify({ filename: file.name, contentType: file.type, size: file.size }),
    }),
  );
  if (direct) {
    await sendToStorage(file, direct.url, direct.fields);
    return direct.media;
  }

  const form = new FormData();
  form.append("file", file);
  return mediaSchema.parse(await request("/api/admin/media", { method: "POST", body: form }));
}

async function sendToStorage(file: File, url: string, fields: Record<string, string>): Promise<void> {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.append(name, value);
  form.append("file", file);
  const response = await fetch(url, { method: "POST", body: form }).catch(() => {
    throw new Error("The upload was interrupted. Check your internet connection and try again.");
  });
  if (response.ok) return;
  const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
  throw new Error(`The photo storage did not accept this file: ${body?.error?.message ?? `HTTP ${response.status}`}`);
}

/** Every font on Google Fonts, read by the server (the browser is not allowed to read Google's list itself). */
export async function listGoogleFonts(): Promise<GoogleFont[]> {
  return googleFontsResponseSchema.parse(await request("/api/admin/fonts")).fonts;
}

/** How publishing works on this server and what it is doing (waiting, running, last result). */
export async function getPublishStatus(): Promise<PublishStatus> {
  return publishStatusSchema.parse(await request("/api/admin/publish"));
}

/** Asks the website host to rebuild the live website from the saved content. */
export async function publishContent(): Promise<PublishStatus> {
  return publishStatusSchema.parse(await request("/api/admin/publish", { method: "POST" }));
}

/** Address of a stored file for the small previews in the forms (online: a small copy from Cloudinary). */
export function mediaPreviewUrl(key: string): string {
  return `${baseUrl}/api/media/${key}?preview`;
}

/** Whether the admin is signed in (or open on localhost), and whether it needs a password at all. */
export async function getSession(): Promise<{ signedIn: boolean; protected: boolean }> {
  const response = await fetch(`${baseUrl}/api/admin/session`);
  return (await response.json()) as { signedIn: boolean; protected: boolean };
}

/** Signs in with the user name and password. Throws with the server's message when it is refused. */
export async function signIn(username: string, password: string): Promise<void> {
  await request("/api/admin/login", { method: "POST", body: JSON.stringify({ username, password }) });
}
