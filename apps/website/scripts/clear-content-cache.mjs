// Next.js keeps fetched content in .next/cache/fetch-cache, and hosts such as Vercel keep that folder between builds:
// a later build could then show old content. Every build starts by dropping it, so it always reads the latest content.
import { rmSync } from "node:fs";

rmSync(".next/cache/fetch-cache", { recursive: true, force: true });
