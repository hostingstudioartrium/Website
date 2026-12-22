import { pageIds, pageInfo } from "@artrium/shared";

const CHECK_EVERY_MS = 15_000;
const TIMEOUT_MS = 10_000;

/** What the server can see of the live website (WEBSITE_URL). */
export type LiveSite = {
  /** When the build that is live now started (its /build.json), or null when it cannot be read. */
  builtAt: () => Promise<string | null>;
  /** The HTML of every page, joined, or null when any page could not be read. */
  pages: () => Promise<string | null>;
};

export function liveSite(url: string): LiveSite {
  let checkedAt = 0;
  let answer: Promise<string | null> = Promise.resolve(null);

  const readBuiltAt = async () => {
    const response = await fetch(`${url}/build.json`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) return null;
    const { builtAt } = (await response.json()) as { builtAt?: unknown };
    return typeof builtAt === "string" && !Number.isNaN(Date.parse(builtAt)) ? new Date(builtAt).toISOString() : null;
  };

  return {
    // The admin asks every few seconds: the website itself is asked at most every 15.
    builtAt() {
      if (Date.now() - checkedAt > CHECK_EVERY_MS) {
        checkedAt = Date.now();
        answer = readBuiltAt().catch(() => null);
      }
      return answer;
    },

    async pages() {
      const paths = [...new Set(pageIds.map((page) => pageInfo[page].path))];
      try {
        const texts = await Promise.all(
          paths.map(async (path) => {
            const response = await fetch(`${url}${path}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return response.text();
          }),
        );
        return texts.join("\n");
      } catch {
        return null;
      }
    },
  };
}
