import type { RetentionCheck } from "../types/retention";

export function isCorsOrNetworkProbeFailure(err: unknown): boolean {
  if (!(err instanceof Error)) return true;
  const msg = err.message.toLowerCase();
  return (
    msg.includes("failed to fetch") ||
    msg.includes("networkerror") ||
    msg.includes("cors") ||
    msg.includes("load failed")
  );
}

export function formatProbeCheck(c: RetentionCheck): string {
  if (c.error && c.httpStatus == null) {
    if (isCorsOrNetworkProbeFailure(new Error(c.error))) return "CORS blocked";
    return "network err";
  }
  if (c.accessible) return `${c.httpStatus} ok`;
  return `${c.httpStatus} gone`;
}
