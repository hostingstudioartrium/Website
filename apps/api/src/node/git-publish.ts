import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { DatabaseSync } from "node:sqlite";
import type { PublishResponse } from "@artrium/shared";
import { AppError } from "../errors";
import type { Publisher } from "../types";
import { cleanUnusedMedia } from "./media-cleanup";

const run = promisify(execFile);

/** Runs git in the data folder and returns its output, trimmed. */
async function git(dataDir: string, ...args: string[]): Promise<string> {
  try {
    const { stdout } = await run("git", ["-C", dataDir, ...args], { maxBuffer: 10 * 1024 * 1024 });
    return stdout.trim();
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error(`Publish: git ${args.join(" ")} failed: ${detail}`);
    throw new AppError(500, "PUBLISH_FAILED", `git ${args[0]} failed. Check the terminal running the server for details.`);
  }
}

/** True when the data folder is inside a git repository that has an upstream branch (so it can push). */
export async function canPublishWithGit(dataDir: string): Promise<boolean> {
  try {
    await run("git", ["-C", dataDir, "rev-parse", "--abbrev-ref", "@{u}"]);
    return true;
  } catch {
    return false;
  }
}

/**
 * Publishing from a local copy of the repository (pnpm dev on your own computer): commits only the content
 * (data/artrium.db and data/media) and pushes it with your own git login. The host rebuilds the live site from it.
 *
 * It refuses rather than guess when the branch is not level with GitHub:
 * - GitHub has commits you do not have (for example content published online): run git pull first.
 * - You have commits that are not pushed yet: pushing content would push those too, so push them yourself first.
 */
export function gitPublisher({ raw, dataDir }: { raw: DatabaseSync; dataDir: string }): Publisher {
  return async function publish(): Promise<PublishResponse> {
    await git(dataDir, "fetch", "--quiet");
    const [ahead = "0", behind = "0"] = (await git(dataDir, "rev-list", "--left-right", "--count", "HEAD...@{u}")).split(/\s+/);
    if (Number(behind) > 0) {
      throw new AppError(409, "PUBLISH_BEHIND", "GitHub has newer changes than this computer (perhaps published online). Run git pull first, then publish.");
    }
    if (Number(ahead) > 0) {
      throw new AppError(409, "PUBLISH_AHEAD", "This computer has commits that are not pushed yet. Push them yourself first: publishing would send them too.");
    }

    const media = await cleanUnusedMedia(raw, dataDir);

    // Only the content: the database and the media folder (deleted files included), nothing else in the repository.
    await git(dataDir, "add", "--all", "--", "artrium.db", "media");
    const changed = (await git(dataDir, "status", "--porcelain", "--", "artrium.db", "media")).split("\n").filter(Boolean);
    if (changed.length === 0) return { status: "unchanged", files: 0, removed: media.removed.length, commit: null, commitUrl: null };

    const removed = changed.filter((line) => line.startsWith("D")).length;
    await git(dataDir, "commit", "--quiet", "-m", "chore: publish content from admin", "--", "artrium.db", "media");
    await git(dataDir, "push", "--quiet");

    const sha = await git(dataDir, "rev-parse", "HEAD");
    const remote = await git(dataDir, "remote", "get-url", "origin").catch(() => "");
    const match = /github\.com[/:](.+?)(?:\.git)?$/.exec(remote);
    return {
      status: "published",
      files: changed.length - removed,
      removed: Math.max(removed, media.removed.length),
      commit: sha,
      commitUrl: match ? `https://github.com/${match[1]}/commit/${sha}` : null,
    };
  };
}
