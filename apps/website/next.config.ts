import type { NextConfig } from "next";

// Shown at /build.json. The first process sets it before any content is read; the build's other processes inherit it.
process.env.WEBSITE_BUILD_STARTED ??= new Date().toISOString();

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
