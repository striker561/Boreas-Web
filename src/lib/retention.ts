import { appendRetentionCheck, getAllRetentionRecords } from "./db";
import { formatProbeCheck, isCorsOrNetworkProbeFailure } from "./probeCheck";
import type { RetentionCheck } from "../types/retention";

export { formatProbeCheck };

export async function probeResultUrl(url: string): Promise<RetentionCheck> {
  const at = Date.now();
  try {
    const response = await fetch(url, {
      method: "GET",
      cache: "no-store",
      headers: { Range: "bytes=0-0" },
    });

    const accessible = response.ok || response.status === 206;
    return {
      at,
      httpStatus: response.status,
      accessible,
    };
  } catch (err) {
    const corsBlocked = isCorsOrNetworkProbeFailure(err);
    return {
      at,
      httpStatus: null,
      accessible: false,
      error: corsBlocked
        ? "CORS blocked — browser cannot fetch R2 URL directly"
        : err instanceof Error
          ? err.message
          : "probe failed",
    };
  }
}

export async function probeRetentionRecord(id: string, url: string) {
  const check = await probeResultUrl(url);
  return appendRetentionCheck(id, check);
}

export async function runRetentionSweep(): Promise<number> {
  const records = await getAllRetentionRecords();
  let probed = 0;

  for (const record of records) {
    if (record.status === "expired_confirmed") continue;
    await probeRetentionRecord(record.id, record.resultUrl);
    probed += 1;
  }

  return probed;
}

export function msUntilExpiry(expectedExpiryAt: number): number {
  return Math.max(0, expectedExpiryAt - Date.now());
}

export function formatExpiryCountdown(expectedExpiryAt: number): string {
  if (!isPlausibleExpiry(expectedExpiryAt)) return "—";
  const ms = msUntilExpiry(expectedExpiryAt);
  if (ms === 0) return "past expiry";
  const mins = Math.floor(ms / 60_000);
  const secs = Math.floor((ms % 60_000) / 1000);
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs}h ${remMins}m`;
  }
  return `${mins}m ${secs}s`;
}

function isPlausibleExpiry(ms: number): boolean {
  return ms >= 1_000_000_000_000;
}
