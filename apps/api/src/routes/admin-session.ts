import { Hono } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { ADMIN_COOKIE, isLocalRequest } from "../middleware/cloudflare-access";
import { SESSION_MS, type AdminAuth } from "../node/admin-auth";

/**
 * Admin sign-in, sign-out and "am I signed in", mounted at /api/admin by server.ts and vercel.ts. These are the only admin
 * routes that answer without a sign-in. `sessions` is null when no good password is set: then nobody can sign in.
 * The cookie is HttpOnly, so page scripts cannot read it, and SameSite=Strict, so other sites cannot send it.
 */
export function adminSessionRoutes(sessions: AdminAuth | null, environment: string) {
  const routes = new Hono();
  const cookie = { httpOnly: true, sameSite: "Strict", path: "/", secure: environment === "production" } as const;

  routes.get("/session", (c) => {
    const signedIn = isLocalRequest(c.req.url, environment) || (sessions?.isSignedIn(getCookie(c, ADMIN_COOKIE)) ?? false);
    return c.json({ signedIn, protected: sessions !== null });
  });

  routes.post("/login", async (c) => {
    if (!sessions) return c.json({ error: { code: "ADMIN_NOT_CONFIGURED", message: "The admin is closed: set ADMIN_PASSWORD on the server." } }, 503);
    const body = (await c.req.json().catch(() => null)) as { username?: unknown; password?: unknown } | null;
    const username = typeof body?.username === "string" ? body.username.slice(0, 200) : "";
    const password = typeof body?.password === "string" ? body.password.slice(0, 200) : "";
    // Render adds the visitor's address as the last entry of X-Forwarded-For, and Vercel sends only that address.
    const ip = c.req.header("x-forwarded-for")?.split(",").pop()?.trim() || "unknown";

    const result = sessions.login(ip, username, password);
    if (result.ok) {
      setCookie(c, ADMIN_COOKIE, result.token, { ...cookie, maxAge: SESSION_MS / 1000 });
      return c.json({ signedIn: true });
    }
    if (result.reason === "locked") {
      c.header("Retry-After", String(result.retryAfterSeconds));
      return c.json({ error: { code: "TOO_MANY_ATTEMPTS", message: "Too many wrong passwords. Wait a few minutes and try again." } }, 429);
    }
    return c.json({ error: { code: "INVALID_LOGIN", message: "Wrong user name or password." } }, 401);
  });

  routes.post("/logout", (c) => {
    sessions?.logout(getCookie(c, ADMIN_COOKIE));
    setCookie(c, ADMIN_COOKIE, "", { ...cookie, maxAge: 0 });
    return c.json({ signedIn: false });
  });

  return routes;
}
