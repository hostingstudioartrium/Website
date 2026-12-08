"use client";

import { ReloadOnError } from "@/components/ui/ReloadOnError";

// Errors inside a page: reload once (see ReloadOnError).
export default function ErrorPage({ error }: { error: Error & { digest?: string } }) {
  return <ReloadOnError error={error} />;
}
