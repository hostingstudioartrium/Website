import { apiErrorSchema } from "@artrium/shared";
import { getCookie } from "hono/cookie";
import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "../types";

/** The cookie that holds the admin's sign-in. */
export const ADMIN_COOKIE = "artrium_admin";

/** True when the request comes to localhost in development: the admin opens there without a sign-in. */
export function isLocalRequest(url: string, environment: string): boolean {
  const { hostname } = new URL(url);
  return environment === "development" && (hostname === "localhost" || hostname === "127.0.0.1");
}

/**
 * Guards every /api/admin route.
 *
 * - Local development on localhost: allowed, so the admin can be tested with `pnpm dev`.
 * - Password protected (ADMIN_PROTECTED): allowed only with a valid sign-in cookie (see admin-auth.ts). Otherwise 401.
 * - Anything else: fail closed with 503, so the admin is never open online without a password.
 */
export const requireAdmin: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (isLocalRequest(c.req.url, c.env.ENVIRONMENT)) {
    await next();
    return;
  }

  if (c.env.ADMIN_PROTECTED) {
    if (c.env.ADMIN_SIGNED_IN(getCookie(c, ADMIN_COOKIE))) {
      await next();
      return;
    }
    return c.json(apiErrorSchema.parse({ error: { code: "UNAUTHORIZED", message: "Sign in to the admin first." } }), 401);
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
