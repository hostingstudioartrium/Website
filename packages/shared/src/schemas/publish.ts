import { z } from "zod";

/**
 * Response body of POST /api/admin/publish.
 *
 * "published": the content (database and new media) was committed to GitHub, and the host rebuilds the website
 * from that commit. "unchanged": GitHub already has exactly this content, so nothing was committed.
 */
export const publishResponseSchema = z.object({
  status: z.enum(["published", "unchanged"]),
  /** How many files the commit changed (the database counts as one). */
  files: z.number().int().nonnegative(),
  /** Link to the commit on GitHub, when one was made. */
  commitUrl: z.url().nullable(),
});

export type PublishResponse = z.infer<typeof publishResponseSchema>;
