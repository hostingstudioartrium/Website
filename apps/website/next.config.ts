import { existsSync, readdirSync } from "node:fs";
import type { NextConfig } from "next";

// Shown at /build.json. The first process sets it before any content is read; the build's other processes inherit it.
process.env.WEBSITE_BUILD_STARTED ??= new Date().toISOString();

// The videos and photos scripts/copy-media.mjs put in public/media: lib/media.ts links to these copies.
const copiedMedia = existsSync("public/media") ? readdirSync("public/media") : [];

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  env: { NEXT_PUBLIC_COPIED_MEDIA: copiedMedia.join(",") },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
