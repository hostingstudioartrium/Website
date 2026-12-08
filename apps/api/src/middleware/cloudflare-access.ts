import { apiErrorSchema } from "@artrium/shared";
import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "../types";

/**
 * Guards every /api/admin route.
 *
 * - Local development (ENVIRONMENT=development and the request host is localhost or 127.0.0.1):
 *   allowed, so the admin can be tested with `pnpm dev`. Nothing is shared with the public internet.
 * - Any other host: fail closed with 503. Production must verify the Cloudflare Access JWT
 *   (`Cf-Access-Jwt-Assertion`: signature, audience and issuer against CLOUDFLARE_ACCESS_TEAM_DOMAIN
 *   and CLOUDFLARE_ACCESS_AUD). That verification is not implemented yet, so admin routes stay closed.
 *
 * No custom password authentication is implemented in this project.
 */
export const requireAdmin: MiddlewareHandler<AppEnv> = async (c, next) => {
  const { hostname } = new URL(c.req.url);
  const isLocal = c.env.ENVIRONMENT === "development" && (hostname === "localhost" || hostname === "127.0.0.1");

  if (isLocal) {
    await next();
    return;
  }

  return c.json(
    apiErrorSchema.parse({
      error: {
        code: "ADMIN_NOT_CONFIGURED",
        message: "Admin access needs Cloudflare Access JWT verification, which is not implemented yet.",
      },
    }),
    503,
  );
};
