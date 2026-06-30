/** Parse S3/R2 presigned URL expiry from X-Amz-Date + X-Amz-Expires query params. */
export function parsePresignedUrlExpiry(url: string): number | null {
  try {
    const params = new URL(url).searchParams;
    const dateRaw = params.get("X-Amz-Date");
    const expiresRaw = params.get("X-Amz-Expires");
    if (!dateRaw || !expiresRaw) return null;

    const signedAt = parseAmzDate(dateRaw);
    const expiresSec = Number.parseInt(expiresRaw, 10);
    if (!Number.isFinite(signedAt) || !Number.isFinite(expiresSec)) return null;

    return signedAt + expiresSec * 1000;
  } catch {
    return null;
  }
}

function parseAmzDate(raw: string): number {
  const match = raw.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);
  if (!match) return NaN;
  const [, y, mo, d, h, mi, s] = match;
  return Date.UTC(+y!, +mo! - 1, +d!, +h!, +mi!, +s!);
}

/** Wall-clock ms — rejects performance.now()-style values (< year ~2001). */
export function isPlausibleEpochMs(ms: number): boolean {
  return ms >= 1_000_000_000_000;
}

export function completedAtFromUrlExpiry(
  urlExpiresAt: number,
  ttlSeconds: number,
): number {
  return urlExpiresAt - ttlSeconds * 1000;
}
