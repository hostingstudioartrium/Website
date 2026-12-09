import { z } from "zod";

/**
 * Result of one publish.
 *
 * "published": the content (database and media) was committed to GitHub, and the host rebuilds the website from
 * that commit. "unchanged": GitHub already has exactly this content, so nothing was committed.
 */
export const publishResponseSchema = z.object({
  status: z.enum(["published", "unchanged"]),
  /** How many files the commit added or changed (the database counts as one). */
  files: z.number().int().nonnegative(),
  /** How many unused media files were deleted (from the server and from GitHub). */
  removed: z.number().int().nonnegative(),
  /** Link to the commit on GitHub, when one was made. */
  commitUrl: z.url().nullable(),
});

export type PublishResponse = z.infer<typeof publishResponseSchema>;

/**
 * GET /api/admin/publish: how publishing works on this server and what it is doing.
 *
 * mode "github": the online server commits through the GitHub API, and publishes by itself a short while after the
 * last change (auto). mode "git": a local copy of the repository commits and pushes with git, on the button only.
 * mode "off": publishing is not set up.
 */
export const publishStatusSchema = z.object({
  mode: z.enum(["github", "git", "off"]),
  /** True when changes are published by themselves, `autoDelaySeconds` after the last one. */
  auto: z.boolean(),
  autoDelaySeconds: z.number().int().nonnegative(),
  /** When the next automatic publish runs, or null when nothing is waiting. */
  dueAt: z.iso.datetime().nullable(),
  running: z.boolean(),
  last: z.object({ at: z.iso.datetime(), result: publishResponseSchema }).nullable(),
  /** Message of the last failed publish, cleared by the next successful one. */
  lastError: z.string().nullable(),
});

export type PublishStatus = z.infer<typeof publishStatusSchema>;
