"use client";

import { useEffect } from "react";

const KEY = "artrium-error-reload";
const WINDOW_MS = 10_000;

// A page change can fail when the site was redeployed while the tab was open (the tab asks for code files the
// new build no longer has) or while the server was waking up. A fresh load fixes both, so reload once; if the
// error comes back within ten seconds, stop and show a message instead, so it can never loop.
export function ReloadOnError({ error }: { error: Error }) {
  useEffect(() => {
    console.error(error);
    const last = Number(window.sessionStorage.getItem(KEY) ?? 0);
    if (Date.now() - last > WINDOW_MS) {
      window.sessionStorage.setItem(KEY, String(Date.now()));
      window.location.reload();
    }
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-lg">This page couldn’t load.</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="rounded-full bg-[#b25a41] px-5 py-2 text-sm text-white"
      >
        Reload
      </button>
    </div>
  );
}
