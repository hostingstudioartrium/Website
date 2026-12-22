import type { PublishResponse, PublishStatus } from "@artrium/shared";
import { AppError } from "../errors";
import type { PublishControl, Publisher } from "../types";

/**
 * Runs publishes one at a time and, when `autoDelayMs` is set, publishes by itself that long after the last change
 * in the admin. Every new change restarts the wait, so a burst of edits becomes one publish (and one rebuild).
 */
export function publishQueue(
  mode: "deploy",
  publisher: Publisher,
  autoDelayMs: number | null,
  /** When the live website's build started, so the admin can tell when a publish is live. */
  liveBuiltAt: () => Promise<string | null>,
): PublishControl {
  let timer: NodeJS.Timeout | null = null;
  let dueAt: number | null = null;
  let running: Promise<PublishResponse> | null = null;
  let last: PublishStatus["last"] = null;
  let lastError: string | null = null;

  const cancelTimer = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    dueAt = null;
  };

  // A second request while one publish runs waits for it and gets the same answer.
  const publishNow = () => {
    if (running) return running;
    cancelTimer();
    const at = new Date().toISOString(); // before the rebuild is asked for: the build that follows starts later
    running = publisher()
      .then((result) => {
        last = { at, result };
        lastError = null;
        return result;
      })
      .catch((error: unknown) => {
        lastError = error instanceof Error ? error.message : "Publishing failed.";
        throw error instanceof AppError ? error : new AppError(500, "PUBLISH_FAILED", lastError);
      })
      .finally(() => {
        running = null;
      });
    return running;
  };

  return {
    publishNow,

    changed() {
      if (autoDelayMs === null) return;
      cancelTimer();
      dueAt = Date.now() + autoDelayMs;
      timer = setTimeout(() => {
        // The error is kept in lastError and shown in the admin; nothing else to do here.
        publishNow().catch(() => undefined);
      }, autoDelayMs);
    },

    status: async () => ({
      mode,
      auto: autoDelayMs !== null,
      autoDelaySeconds: autoDelayMs === null ? 0 : Math.round(autoDelayMs / 1000),
      dueAt: dueAt === null ? null : new Date(dueAt).toISOString(),
      running: running !== null,
      last,
      lastError,
      liveBuiltAt: await liveBuiltAt(),
    }),
  };
}
