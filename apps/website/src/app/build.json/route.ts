// /build.json: when the build of this website started (set in next.config.ts). The content is read after that moment,
// so the admin can tell that everything saved before it is on the live site.
export const dynamic = "force-static";

export function GET() {
  return Response.json({ builtAt: process.env.WEBSITE_BUILD_STARTED ?? null });
}
