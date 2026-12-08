import { healthResponseSchema, type HealthResponse } from "@artrium/shared";

// Only the public API base URL is read here. Never add secrets to frontend code.
const baseUrl = import.meta.env.VITE_API_BASE_URL ?? "";

export async function fetchApiHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const response = await fetch(`${baseUrl}/api/health`, { signal });
  if (!response.ok) {
    throw new Error(`API responded with HTTP ${response.status}`);
  }
  // Validate the response against the shared contract before using it.
  return healthResponseSchema.parse(await response.json());
}
