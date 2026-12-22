import { z } from "zod";

/** Result of one publish: the website host was asked to rebuild, and it reads the latest content while it builds. */
export const publishResponseSchema = z.object({
  /** How many unused media files were deleted. */
  removed: z.number().int().nonnegative(),
});

export type PublishResponse = z.infer<typeof publishResponseSchema>;

/**
 * GET /api/admin/publish: how publishing works on this server and what it is doing.
 *
 * mode "deploy": the server asks the website host to rebuild (a deploy hook), and publishes by itself a short while
 * after the last change (auto). mode "off": publishing is not set up.
 */
export const publishStatusSchema = z.object({
  mode: z.enum(["deploy", "off"]),
  /** True when changes are published by themselves, `autoDelaySeconds` after the last one. */
  auto: z.boolean(),
  autoDelaySeconds: z.number().int().nonnegative(),
  /** When the next automatic publish runs, or null when nothing is waiting. */
  dueAt: z.iso.datetime().nullable(),
  running: z.boolean(),
  /** The last publish that was started, and when. Forgotten when the server restarts. */
  last: z.object({ at: z.iso.datetime(), result: publishResponseSchema }).nullable(),
  /** Message of the last failed publish, cleared by the next successful one. */
  lastError: z.string().nullable(),
  /**
   * When the build that is live now started, or null when unknown. The build reads the content after that moment, so
   * a publish is live once this is later than the publish.
   */
  liveBuiltAt: z.iso.datetime().nullable(),
});

export type PublishStatus = z.infer<typeof publishStatusSchema>;
