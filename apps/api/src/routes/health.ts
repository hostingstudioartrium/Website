import { Hono } from "hono";
import { checkDatabase, getHealth } from "../services/health.service";
import type { AppEnv } from "../types";

export const healthRoutes = new Hono<AppEnv>();

// GET /api/health — liveness check, no bindings required.
healthRoutes.get("/", (c) => c.json(getHealth(c.env.ENVIRONMENT)));

// GET /api/health/db — confirms the database can be queried.
healthRoutes.get("/db", async (c) => {
  const result = await checkDatabase(c.env.DB);
  return c.json(result, result.status === "ok" ? 200 : 503);
});
