"use client";

import { ReloadOnError } from "@/components/ui/ReloadOnError";

// Errors in the root layout itself, which replace the whole document: reload once (see ReloadOnError).
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  return (
    <html lang="en">
      <body>
        <ReloadOnError error={error} />
      </body>
    </html>
  );
}
