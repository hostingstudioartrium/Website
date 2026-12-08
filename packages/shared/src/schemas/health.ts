import { z } from "zod";

/** Response body returned by GET /api/health. */
export const healthResponseSchema = z.object({
  status: z.literal("ok"),
  service: z.literal("artrium-api"),
  environment: z.string(),
  timestamp: z.iso.datetime(),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;
