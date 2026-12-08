import type { ContentfulStatusCode } from "hono/utils/http-status";

/** An error with an HTTP status and a stable code. Its message is safe to return to clients. */
export class AppError extends Error {
  constructor(
    readonly status: ContentfulStatusCode,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}
