import { apiErrorSchema } from "@artrium/shared";
import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "../types";

/**
 * Guards every /api/admin route.
 *
 * - Local development (ENVIRONMENT=development and the request host is localhost or 127.0.0.1):
 *   allowed, so the admin can be tested with `pnpm dev`. Nothing is shared with the public internet.
 * - Password protected (ADMIN_PROTECTED): allowed. The server (src/server.ts) has already checked the
 *   ADMIN_USER / ADMIN_PASSWORD from the environment with HTTP Basic Auth before the request got here.
 * - Anything else: fail closed with 503, so the admin is never open online without a password.
 */
export const requireAdmin: MiddlewareHandler<AppEnv> = async (c, next) => {
  const { hostname } = new URL(c.req.url);
  const isLocal = c.env.ENVIRONMENT === "development" && (hostname === "localhost" || hostname === "127.0.0.1");

  if (isLocal || c.env.ADMIN_PROTECTED) {
    await next();
    return;
  }

  return c.json(
    apiErrorSchema.parse({
      error: {
        code: "ADMIN_NOT_CONFIGURED",
        message: "The admin is closed: set ADMIN_PASSWORD (12 characters or more) on the server to open it.",
      },
    }),
    503,
  );
};
