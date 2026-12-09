import { useCallback, useEffect, useState } from "react";
import type { PublishResponse, PublishStatus } from "@artrium/shared";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { getPublishStatus, publishContent } from "@/services/admin-api";

const POLL_MS = 5000;

function describe(result: PublishResponse): string {
  const removed = result.removed > 0 ? ` Removed ${result.removed} unused ${result.removed === 1 ? "file" : "files"}.` : "";
  if (result.status === "unchanged") return `Nothing new to publish: the live site already has these changes.${removed}`;
  const files = `${result.files} ${result.files === 1 ? "file" : "files"}`;
  return `Published ${files}.${removed} The live site updates in a few minutes, once it has rebuilt.`;
}

function secondsUntil(iso: string, now: number): number {
  return Math.max(0, Math.ceil((Date.parse(iso) - now) / 1000));
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

// Sends saved changes (texts, images, projects, settings) to the live website. Online, the server also publishes by
// itself a short while after the last change; this card shows the countdown, the last result and any error.
export function PublishCard() {
  const [status, setStatus] = useState<PublishStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const refresh = useCallback(async () => {
    try {
      setStatus(await getPublishStatus());
    } catch {
      // Status is a nice-to-have: keep showing the last one.
    }
  }, []);

  useEffect(() => {
    void refresh();
    const poll = window.setInterval(() => void refresh(), POLL_MS);
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.clearInterval(poll);
      window.clearInterval(tick);
    };
  }, [refresh]);

  const publish = async () => {
    setBusy(true);
    setError(null);
    try {
      await publishContent();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Publishing failed.");
    } finally {
      setBusy(false);
      void refresh();
    }
  };

  const off = status?.mode === "off";
  const running = busy || status?.running === true;
  const shownError = error ?? status?.lastError ?? null;

  return (
    <Card className="mt-4">
      <CardTitle>Publish to the live site</CardTitle>
      <p className="mt-2 text-sm text-muted-foreground">
        {status?.mode === "github" && status.auto
          ? `Changes are published by themselves ${clock(status.autoDelaySeconds)} after your last edit. Publish now to send them straight away.`
          : status?.mode === "git"
            ? "Publishing from this computer commits the content and pushes it to GitHub with your git login."
            : "Saved changes only reach the live website after publishing."}{" "}
        Unused uploads are deleted when publishing.
      </p>

      <Button className="mt-4" onClick={publish} disabled={running || off || status === null}>
        {running ? "Publishing…" : "Publish now"}
      </Button>

      <div className="mt-3 space-y-1 text-sm" aria-live="polite">
        {off && <p className="text-muted-foreground">Publishing is not set up on this server (GITHUB_TOKEN and GITHUB_REPO).</p>}
        {!running && status?.dueAt && <p>Changes waiting: publishing automatically in {clock(secondsUntil(status.dueAt, now))}.</p>}
        {shownError ? (
          <p className="text-destructive">{shownError}</p>
        ) : (
          status?.last && (
            <p className="text-green-700">
              {describe(status.last.result)}{" "}
              <span className="text-muted-foreground">({new Date(status.last.at).toLocaleTimeString()})</span>
              {status.last.result.commitUrl && (
                <>
                  {" "}
                  <a href={status.last.result.commitUrl} target="_blank" rel="noreferrer" className="underline">
                    View on GitHub
                  </a>
                </>
              )}
            </p>
          )
        )}
      </div>
    </Card>
  );
}
