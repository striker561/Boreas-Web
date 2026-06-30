import {
  completedAtFromUrlExpiry,
  isPlausibleEpochMs,
  parsePresignedUrlExpiry,
} from "./presignedUrl";
import type {
  NewRetentionRecord,
  RetentionCheck,
  RetentionRecord,
  RetentionStatus,
} from "../types/retention";

const DB_NAME = "boreas-debug";
const DB_VERSION = 1;
const STORE = "retention";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: "id" });
        store.createIndex("expectedExpiryAt", "expectedExpiryAt", {
          unique: false,
        });
        store.createIndex("completedAt", "completedAt", { unique: false });
      }
    };
  });
}

function deriveStatus(
  record: RetentionRecord,
  latestCheck: RetentionCheck | undefined,
): RetentionStatus {
  if (!latestCheck) return "monitoring";
  if (latestCheck.error && latestCheck.httpStatus == null) return "probe_error";

  const now = Date.now();
  const pastExpiry = now >= record.expectedExpiryAt;

  if (latestCheck.accessible) {
    return pastExpiry ? "claim_failed" : "accessible";
  }

  if (pastExpiry) return "expired_confirmed";
  return "monitoring";
}

/** Fix records that stored performance.now() instead of Date.now(). */
export function repairRetentionRecord(
  record: RetentionRecord,
): RetentionRecord {
  const urlExpiresAt = parsePresignedUrlExpiry(record.resultUrl);
  let completedAt = record.completedAt;

  if (!isPlausibleEpochMs(completedAt)) {
    completedAt =
      urlExpiresAt != null
        ? completedAtFromUrlExpiry(urlExpiresAt, record.ttlSeconds)
        : Date.now();
  }

  const expectedExpiryAt =
    urlExpiresAt ?? completedAt + record.ttlSeconds * 1000;
  const lastCheck = record.checks.at(-1);
  const status = lastCheck
    ? deriveStatus({ ...record, completedAt, expectedExpiryAt }, lastCheck)
    : record.status;

  return {
    ...record,
    completedAt,
    expectedExpiryAt,
    urlExpiresAt: urlExpiresAt ?? record.urlExpiresAt ?? null,
    status,
  };
}

function buildRecord(input: NewRetentionRecord): RetentionRecord {
  const urlExpiresAt = parsePresignedUrlExpiry(input.resultUrl);
  let completedAt = input.completedAt;

  if (!isPlausibleEpochMs(completedAt)) {
    completedAt =
      urlExpiresAt != null
        ? completedAtFromUrlExpiry(urlExpiresAt, input.ttlSeconds)
        : Date.now();
  }

  const expectedExpiryAt =
    urlExpiresAt ?? completedAt + input.ttlSeconds * 1000;

  return {
    id: input.jobId,
    jobId: input.jobId,
    resultUrl: input.resultUrl,
    filename: input.filename,
    completedAt,
    ttlSeconds: input.ttlSeconds,
    expectedExpiryAt,
    urlExpiresAt,
    checks: [],
    lastCheckAt: null,
    status: "monitoring",
  };
}

export async function saveRetentionRecord(
  input: NewRetentionRecord,
): Promise<RetentionRecord> {
  const db = await openDb();
  const record = buildRecord(input);

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    const getReq = store.get(record.id);
    getReq.onsuccess = () => {
      const existing = getReq.result as RetentionRecord | undefined;
      if (existing) {
        resolve(repairRetentionRecord(existing));
        return;
      }
      const putReq = store.put(record);
      putReq.onsuccess = () => resolve(record);
      putReq.onerror = () => reject(putReq.error);
    };
    getReq.onerror = () => reject(getReq.error);
  });
}

async function persistRecord(record: RetentionRecord): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const putReq = tx.objectStore(STORE).put(record);
    putReq.onsuccess = () => resolve();
    putReq.onerror = () => reject(putReq.error);
  });
}

export async function getAllRetentionRecords(): Promise<RetentionRecord[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const store = tx.objectStore(STORE);
    const request = store.getAll();
    request.onsuccess = () => {
      const raw = request.result as RetentionRecord[];
      const repaired = raw.map(repairRetentionRecord);

      void (async () => {
        for (let i = 0; i < raw.length; i++) {
          const before = raw[i]!;
          const after = repaired[i]!;
          if (
            before.completedAt !== after.completedAt ||
            before.expectedExpiryAt !== after.expectedExpiryAt ||
            before.status !== after.status
          ) {
            await persistRecord(after);
          }
        }
      })();

      repaired.sort((a, b) => b.completedAt - a.completedAt);
      resolve(repaired);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function appendRetentionCheck(
  id: string,
  check: RetentionCheck,
): Promise<RetentionRecord | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    const getReq = store.get(id);
    getReq.onsuccess = () => {
      const raw = getReq.result as RetentionRecord | undefined;
      if (!raw) {
        resolve(null);
        return;
      }
      const record = repairRetentionRecord(raw);
      const updated: RetentionRecord = {
        ...record,
        checks: [...record.checks, check],
        lastCheckAt: check.at,
      };
      updated.status = deriveStatus(updated, check);
      const putReq = store.put(updated);
      putReq.onsuccess = () => resolve(updated);
      putReq.onerror = () => reject(putReq.error);
    };
    getReq.onerror = () => reject(getReq.error);
  });
}

export async function deleteRetentionRecord(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const request = tx.objectStore(STORE).delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function clearRetentionRecords(): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const request = tx.objectStore(STORE).clear();
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}
