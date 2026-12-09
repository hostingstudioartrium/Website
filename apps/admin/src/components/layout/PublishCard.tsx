import { useCallback, useEffect, useState } from "react";
import type { PublishResponse, PublishStatus } from "@artrium/shared";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { getPublishStatus, publishContent } from "@/services/admin-api";

const POLL_MS = 5000;
const DEPLOY_KEY = "artrium.publish.deploy";
const SLOW_DEPLOY_MS = 15 * 60 * 1000;

/**
 * The last publish, followed until the live site runs it. `liveAt` is the commit the server ran when the publish was
 * seen; once the server reports a different one, the host has deployed again, with the published content.
 * Kept in the browser, because the server forgets its last publish when it restarts with the new version.
 */
type Deploy = { commit: string; liveAt: string | null; at: number; done: boolean };

function isDeploy(value: unknown): value is Deploy {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.commit === "string" && (typeof v.liveAt === "string" || v.liveAt === null) && typeof v.at === "number" && typeof v.done === "boolean";
}

function loadDeploy(): Deploy | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(DEPLOY_KEY) ?? "null");
    return isDeploy(value) ? value : null;
  } catch {
    return null;
  }
}

const short = (commit: string) => commit.slice(0, 7);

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
  const [deploy, setDeploy] = useState<Deploy | null>(loadDeploy);

  // Follow the latest publish: start tracking a new one, and mark it live once the server runs a newer commit.
  useEffect(() => {
    if (!status) return;
    setDeploy((current) => {
      let next = current;
      const published = status.last?.result.commit;
      if (status.last && published && published !== current?.commit) {
        next = { commit: published, liveAt: status.liveCommit, at: Date.parse(status.last.at), done: false };
      }
      if (next && !next.done && status.liveCommit && status.liveCommit !== next.liveAt) next = { ...next, done: true };
      if (next !== current && next) localStorage.setItem(DEPLOY_KEY, JSON.stringify(next));
      return next;
    });
  }, [status]);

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
        {deploy && !deploy.done && status?.liveCommit && (
          now - deploy.at < SLOW_DEPLOY_MS ? (
            <p>
              Rebuilding the live site with commit {short(deploy.commit)}… started {Math.max(0, Math.floor((now - deploy.at) / 60000))} min ago, usually 3 to 5
              minutes. This page keeps checking.
            </p>
          ) : (
            <p className="text-destructive">
              Commit {short(deploy.commit)} is not live after 15 minutes: check Events on Render, a deploy may have failed.
            </p>
          )
        )}
        {deploy && !deploy.done && status && !status.liveCommit && (
          <p className="text-muted-foreground">The host rebuilds the live site from commit {short(deploy.commit)} in a few minutes.</p>
        )}
        {deploy?.done && (
          <p className="text-green-700">
            Live site updated: it now runs the content published at {new Date(deploy.at).toLocaleTimeString()} (commit {short(deploy.commit)}).
          </p>
        )}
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
