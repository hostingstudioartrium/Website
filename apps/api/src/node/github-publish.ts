import { createHash } from "node:crypto";
import { readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import type { PublishResponse } from "@artrium/shared";
import { AppError } from "../errors";
import type { Publisher } from "../types";
import { cleanUnusedMedia } from "./media-cleanup";

type Options = {
  /** Fine-grained GitHub token with "Contents: read and write" on this one repository. Server only. */
  token: string;
  /** owner/name */
  repo: string;
  branch: string;
  /** The open content database, copied with VACUUM INTO so the copy is never half-written. */
  raw: DatabaseSync;
  /** Folder holding artrium.db and media/ on this server. */
  dataDir: string;
};

// Where the content lives in the repository. The host builds the website from these files.
const REPO_DATA = "data";
// GitHub refuses files over 100 MB.
const MAX_FILE_BYTES = 100 * 1024 * 1024;

type Change = { path: string; bytes: Buffer };

/** Git's id for a file's content: the same bytes always give the same id, so unchanged files can be skipped. */
function gitBlobSha(bytes: Buffer): string {
  return createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
}

function hintFor(status: number): string {
  if (status === 401) return "The GitHub token is wrong or has expired: make a new one and update GITHUB_TOKEN.";
  if (status === 403 || status === 404) {
    return "The GitHub token cannot write to this repository: check GITHUB_REPO and the token's \"Contents: read and write\" permission.";
  }
  if (status === 409 || status === 422) return "The branch changed on GitHub while publishing. Try again.";
  return "Try again in a minute.";
}

/**
 * Publishes the content to GitHub as one commit on the branch the host deploys from: a consistent copy of the
 * database, plus any media files GitHub does not have yet. Unused media is deleted first (see media-cleanup.ts), on
 * the server and in the same commit. The host sees the commit and rebuilds the website, which reads its content
 * while it builds.
 */
export function githubPublisher(options: Options): Publisher {
  const { token, repo, branch, raw, dataDir } = options;

  async function github<T>(path: string, body?: unknown, method = body === undefined ? "GET" : "POST"): Promise<T> {
    const response = await fetch(`https://api.github.com/repos/${repo}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "artrium-admin-publish",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) {
      console.error(`Publish: GitHub ${method} ${path} answered HTTP ${response.status}: ${await response.text().catch(() => "")}`);
      throw new AppError(502, "PUBLISH_FAILED", `GitHub refused the publish (HTTP ${response.status}). ${hintFor(response.status)}`);
    }
    return (await response.json()) as T;
  }

  async function snapshotDatabase(): Promise<Buffer> {
    const file = join(tmpdir(), `artrium-publish-${process.pid}-${Date.now()}.db`);
    try {
      raw.exec(`VACUUM INTO '${file.replaceAll("'", "''")}'`);
      return await readFile(file);
    } finally {
      await rm(file, { force: true });
    }
  }

  return async function publish(): Promise<PublishResponse> {
    const head = await github<{ object: { sha: string } }>(`/git/ref/heads/${branch}`);
    const commit = await github<{ tree: { sha: string } }>(`/git/commits/${head.object.sha}`);
    const tree = await github<{ tree: { path: string; sha: string }[] }>(`/git/trees/${commit.tree.sha}?recursive=1`);
    const inRepo = new Map(tree.tree.map((entry) => [entry.path, entry.sha]));

    // Delete unused uploads first, so the database copy below no longer lists them either.
    const media = await cleanUnusedMedia(raw, dataDir);

    const changes: Change[] = [];
    const database = await snapshotDatabase();
    if (inRepo.get(`${REPO_DATA}/artrium.db`) !== gitBlobSha(database)) {
      changes.push({ path: `${REPO_DATA}/artrium.db`, bytes: database });
    }
    // Media files are never changed after upload (each has its own random name), so only missing ones are sent.
    for (const name of media.kept) {
      const path = `${REPO_DATA}/media/${name}`;
      if (!inRepo.has(path)) changes.push({ path, bytes: await readFile(join(dataDir, "media", name)) });
    }
    // Media in GitHub that nothing uses any more is deleted there too (git history still has it).
    const deletions = [...inRepo.keys()].filter((path) => {
      const name = path.startsWith(`${REPO_DATA}/media/`) ? path.slice(REPO_DATA.length + 7) : null;
      return name !== null && !name.includes("/") && !media.isKept(name);
    });

    if (changes.length === 0 && deletions.length === 0) {
      return { status: "unchanged", files: 0, removed: media.removed.length, commit: null, commitUrl: null };
    }

    const tooBig = changes.find((change) => change.bytes.length > MAX_FILE_BYTES);
    if (tooBig) {
      throw new AppError(413, "PUBLISH_FILE_TOO_LARGE", `${tooBig.path} is over 100 MB, which GitHub does not accept. Upload a smaller file.`);
    }

    // One blob per file, then one tree and one commit, so the host rebuilds once.
    // A null sha deletes the file from the tree.
    const entries: { path: string; mode: string; type: string; sha: string | null }[] = deletions.map((path) => ({
      path,
      mode: "100644",
      type: "blob",
      sha: null,
    }));
    for (const change of changes) {
      const blob = await github<{ sha: string }>("/git/blobs", { content: change.bytes.toString("base64"), encoding: "base64" });
      entries.push({ path: change.path, mode: "100644", type: "blob", sha: blob.sha });
    }
    const newTree = await github<{ sha: string }>("/git/trees", { base_tree: commit.tree.sha, tree: entries });
    const summary = [...changes.map((change) => `- ${change.path}`), ...deletions.map((path) => `- removed ${path}`)];
    const newCommit = await github<{ sha: string; html_url: string }>("/git/commits", {
      message: `chore: publish content from admin\n\n${summary.join("\n")}`,
      tree: newTree.sha,
      parents: [head.object.sha],
    });
    // Not forced: if someone pushed in the meantime, GitHub refuses and nothing is overwritten.
    await github(`/git/refs/heads/${branch}`, { sha: newCommit.sha, force: false }, "PATCH");

    return { status: "published", files: changes.length, removed: new Set([...media.removed, ...deletions.map((path) => path.slice(REPO_DATA.length + 7))]).size, commit: newCommit.sha, commitUrl: newCommit.html_url };
  };
}
