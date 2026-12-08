import { useEffect, useState } from "react";
import type { HealthResponse } from "@artrium/shared";
import { fetchApiHealth } from "@/services/api-client";

export type ApiHealthState =
  | { status: "loading" }
  | { status: "ok"; data: HealthResponse }
  | { status: "error"; message: string };

export function useApiHealth(): ApiHealthState {
  const [state, setState] = useState<ApiHealthState>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    fetchApiHealth(controller.signal)
      .then((data) => setState({ status: "ok", data }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message = error instanceof Error ? error.message : "Unknown error";
        setState({ status: "error", message });
      });
    return () => controller.abort();
  }, []);

  return state;
}
