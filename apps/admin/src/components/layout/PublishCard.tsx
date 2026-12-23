import { useCallback, useEffect, useState } from "react";
import type { PublishStatus } from "@artrium/shared";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { getPublishStatus, publishContent } from "@/services/admin-api";

const POLL_MS = 5000;
const DEPLOY_KEY = "artrium.publish.deploy";
const SLOW_DEPLOY_MS = 15 * 60 * 1000;

/**
 * The last publish, followed until the live site shows it: once the live site's build started after the publish.
 * Kept in the browser, because the server forgets its last publish when it restarts.
 */
type Deploy = { at: number; done: boolean };

function loadDeploy(): Deploy | null {
  try {
    const value = JSON.parse(localStorage.getItem(DEPLOY_KEY) ?? "null") as Partial<Deploy> | null;
    return typeof value?.at === "number" && typeof value.done === "boolean" ? { at: value.at, done: value.done } : null;
  } catch {
    return null;
  }
}

const time = (at: number) => new Date(at).toLocaleTimeString();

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

  // Follow the latest publish: start tracking a new one, and mark it live once the live site was built after it.
  useEffect(() => {
    if (!status) return;
    setDeploy((current) => {
      let next = current;
      const startedAt = status.last ? Date.parse(status.last.at) : null;
      if (startedAt !== null && startedAt > (current?.at ?? 0)) next = { at: startedAt, done: false };
      if (next && !next.done && status.liveBuiltAt && Date.parse(status.liveBuiltAt) >= next.at) next = { ...next, done: true };
      if (next !== current && next) localStorage.setItem(DEPLOY_KEY, JSON.stringify(next));
      return next;
    });
  }, [status]);

  // On Vercel each request can reach another copy of the server, which may not know the last publish: keep the one we have.
  const show = useCallback((next: PublishStatus) => setStatus((current) => ({ ...next, last: next.last ?? current?.last ?? null })), []);

  const refresh = useCallback(async () => {
    try {
      show(await getPublishStatus());
    } catch {
      // Status is a nice-to-have: keep showing the last one.
    }
  }, [show]);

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
      show(await publishContent());
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Publishing failed.");
      void refresh();
    } finally {
      setBusy(false);
    }
  };

  const off = status?.mode === "off";
  const running = busy || status?.running === true;
  const shownError = error ?? status?.lastError ?? null;

  return (
    <Card className="mt-4">
      <CardTitle>Publish to the live site</CardTitle>
      <p className="mt-2 text-sm text-muted-foreground">
        {status?.mode === "deploy" && status.auto
          ? `Changes are published by themselves ${clock(status.autoDelaySeconds)} after your last edit. Publish now to send them straight away.`
          : "Saved changes only reach the live website after publishing."}{" "}
        Unused uploads are deleted when publishing.
      </p>

      <Button className="mt-4" onClick={publish} disabled={running || off || status === null}>
        {running ? "Publishing…" : "Publish now"}
      </Button>

      <div className="mt-3 space-y-1 text-sm" aria-live="polite">
        {off && <p className="text-muted-foreground">Publishing is not set up on this server (DEPLOY_HOOK_URL).</p>}
        {!running && status?.dueAt && <p>Changes waiting: publishing automatically in {clock(secondsUntil(status.dueAt, now))}.</p>}
        {deploy && !deploy.done && (
          now - deploy.at < SLOW_DEPLOY_MS ? (
            <p>
              Rebuilding the live site… started {Math.max(0, Math.floor((now - deploy.at) / 60000))} min ago, usually 1 to 3 minutes. This page keeps
              checking.
            </p>
          ) : (
            <p className="text-destructive">
              The changes published at {time(deploy.at)} are not live after 15 minutes: check Deployments on Vercel, the build may have failed.
            </p>
          )
        )}
        {deploy?.done && <p className="text-green-700">Live site updated with everything published at {time(deploy.at)}.</p>}
        {status?.last && status.last.result.removed > 0 && (
          <p className="text-muted-foreground">
            Deleted {status.last.result.removed} unused {status.last.result.removed === 1 ? "file" : "files"}.
          </p>
        )}
        {shownError && <p className="text-destructive">{shownError}</p>}
      </div>
    </Card>
  );
}
