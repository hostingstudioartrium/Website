import { Hono } from "hono";
import { errorHandler, notFoundHandler } from "./middleware/error-handler";
import { adminRoutes } from "./routes/admin";
import { contentRoutes } from "./routes/content";
import { healthRoutes } from "./routes/health";
import { mediaRoutes } from "./routes/media";
import type { AppEnv } from "./types";

export function createApp() {
  const app = new Hono<AppEnv>();

  app.onError(errorHandler);
  app.notFound(notFoundHandler);

  app.route("/api/health", healthRoutes);
  app.route("/api/content", contentRoutes);
  app.route("/api/media", mediaRoutes);
  app.route("/api/admin", adminRoutes);

  return app;
}
