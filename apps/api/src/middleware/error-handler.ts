import { apiErrorSchema, type ApiError } from "@artrium/shared";
import type { ErrorHandler, NotFoundHandler } from "hono";
import { ZodError } from "zod";
import { AppError } from "../errors";
import type { AppEnv } from "../types";

function errorBody(code: string, message: string): ApiError {
  return apiErrorSchema.parse({ error: { code, message } });
}

// Errors are returned in the shared apiErrorSchema envelope. Internal details are logged, not exposed.
export const errorHandler: ErrorHandler<AppEnv> = (err, c) => {
  if (err instanceof AppError) {
    return c.json(errorBody(err.code, err.message), err.status);
  }
  if (err instanceof ZodError) {
    const message = err.issues.map((issue) => `${issue.path.join(".") || "body"}: ${issue.message}`).join("; ");
    return c.json(errorBody("VALIDATION_ERROR", message), 400);
  }
  console.error(err);
  return c.json(errorBody("INTERNAL_ERROR", "An unexpected error occurred."), 500);
};

export const notFoundHandler: NotFoundHandler<AppEnv> = (c) =>
  c.json(errorBody("NOT_FOUND", `No route for ${c.req.method} ${new URL(c.req.url).pathname}`), 404);
