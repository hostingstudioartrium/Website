import { useState } from "react";
import type { PublishResponse } from "@artrium/shared";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { publishContent } from "@/services/admin-api";

type State =
  | { status: "idle" }
  | { status: "publishing" }
  | { status: "done"; result: PublishResponse }
  | { status: "error"; message: string };

// Sends every saved change (texts, images, projects, settings) to the live website. The server commits the content
// to GitHub and the host rebuilds the site from it, which takes a few minutes.
export function PublishCard() {
  const [state, setState] = useState<State>({ status: "idle" });

  const publish = async () => {
    setState({ status: "publishing" });
    try {
      setState({ status: "done", result: await publishContent() });
    } catch (error) {
      setState({ status: "error", message: error instanceof Error ? error.message : "Publishing failed." });
    }
  };

  return (
    <Card className="mt-4">
      <CardTitle>Publish to the live site</CardTitle>
      <p className="mt-2 text-sm text-muted-foreground">
        Saved changes only reach the live website after publishing. Publish soon after editing: until then, a server
        restart can lose them.
      </p>
      <Button className="mt-4" onClick={publish} disabled={state.status === "publishing"}>
        {state.status === "publishing" ? "Publishing…" : "Publish"}
      </Button>
      <div className="mt-3 text-sm" aria-live="polite">
        {state.status === "done" && state.result.status === "unchanged" && (
          <span>Nothing new to publish: the live site already has these changes.</span>
        )}
        {state.status === "done" && state.result.status === "published" && (
          <span className="text-green-700">
            Published {state.result.files} {state.result.files === 1 ? "file" : "files"}. The live site updates in a
            few minutes, once it has rebuilt.
            {state.result.commitUrl && (
              <>
                {" "}
                <a href={state.result.commitUrl} target="_blank" rel="noreferrer" className="underline">
                  View on GitHub
                </a>
              </>
            )}
          </span>
        )}
        {state.status === "error" && <span className="text-destructive">{state.message}</span>}
      </div>
    </Card>
  );
}
