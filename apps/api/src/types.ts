import type { PublishResponse, PublishStatus } from "@artrium/shared";

/** A prepared SQL statement. Values are always bound as parameters, never built into the SQL string. */
export type Statement = {
  bind(...values: unknown[]): Statement;
  all<T>(): Promise<{ results: T[] }>;
  first<T>(): Promise<T | null>;
  run(): Promise<{ meta: { changes: number } }>;
};

/** The content database (SQLite). */
export type Database = {
  prepare(sql: string): Statement;
};

export type MediaObject = {
  body: ReadableStream<Uint8Array>;
  /** Size of the whole file, whatever part of it `body` holds. */
  size: number;
  contentType: string;
  etag: string;
};

/** Byte range, both ends included. */
export type ByteRange = { start: number; end: number };

/** Where to POST a file, and the form fields to send with it (the file itself goes in the field "file"). */
export type UploadForm = { url: string; fields: Record<string, string> };

/** Uploaded images, videos and 3D models. */
export type MediaStore = {
  put(key: string, data: ArrayBuffer): Promise<void>;
  /** The file, or only `range` of it. Null when there is no such file. */
  get(key: string, range?: ByteRange): Promise<MediaObject | null>;
  /** Size in bytes, or null when there is no such file. */
  size(key: string): Promise<number | null>;
  /**
   * For stores on a public host: the address browsers can load the file from by themselves, or null when it has to come
   * through this server. `preview` asks for a small copy of a photo.
   */
  publicUrl?(key: string, preview: boolean): string | null;
  /** For stores that take files straight from the browser: a signed form for this one file. `size` is in bytes. */
  directUpload?(key: string, size: number): UploadForm;
  /** Names of all stored files. */
  list(): Promise<string[]>;
  delete(key: string): Promise<void>;
};

/** Asks the website host to rebuild the live website from the current content. */
export type Publisher = () => Promise<PublishResponse>;

/** Publishing on this server: by hand, automatically after changes, and its current state for the admin. */
export type PublishControl = {
  publishNow: () => Promise<PublishResponse>;
  /** Call after every change in the admin: starts (or restarts) the wait before an automatic publish. */
  changed: () => void;
  status: () => Promise<PublishStatus>;
};

export type Bindings = {
  DB: Database;
  MEDIA: MediaStore;
  ENVIRONMENT: string;
  /** True when the server asks for the admin password before any admin request reaches the API. */
  ADMIN_PROTECTED: boolean;
  /** Whether a sign-in cookie belongs to a signed-in admin. */
  ADMIN_SIGNED_IN: (token: string | undefined) => boolean;
  /** Null when publishing is not set up on this server. */
  PUBLISH: PublishControl | null;
};

export type AppEnv = {
  Bindings: Bindings;
};
