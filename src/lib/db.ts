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

export async function saveRetentionRecord(
  input: NewRetentionRecord,
): Promise<RetentionRecord> {
  const db = await openDb();
  const record: RetentionRecord = {
    id: input.jobId,
    jobId: input.jobId,
    resultUrl: input.resultUrl,
    filename: input.filename,
    completedAt: input.completedAt,
    ttlSeconds: input.ttlSeconds,
    expectedExpiryAt: input.completedAt + input.ttlSeconds * 1000,
    checks: [],
    lastCheckAt: null,
    status: "monitoring",
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    const getReq = store.get(record.id);
    getReq.onsuccess = () => {
      if (getReq.result) {
        resolve(getReq.result as RetentionRecord);
        return;
      }
      const putReq = store.put(record);
      putReq.onsuccess = () => resolve(record);
      putReq.onerror = () => reject(putReq.error);
    };
    getReq.onerror = () => reject(getReq.error);
  });
}

export async function getAllRetentionRecords(): Promise<RetentionRecord[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const store = tx.objectStore(STORE);
    const request = store.getAll();
    request.onsuccess = () => {
      const records = (request.result as RetentionRecord[]).sort(
        (a, b) => b.completedAt - a.completedAt,
      );
      resolve(records);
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
      const record = getReq.result as RetentionRecord | undefined;
      if (!record) {
        resolve(null);
        return;
      }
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
