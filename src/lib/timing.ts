import type {
  JobStatus,
  MediaJobResponse,
  StageTimings,
} from "../types/boreas";

export function formatDuration(ms: number | null | undefined): string {
  if (ms == null) return "—";
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

export function formatLocalTime(at: number): string {
  return new Date(at).toLocaleTimeString(undefined, {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    fractionalSecondDigits: 3,
  });
}

export function computeStageTimings(
  uploadStartedAt: number | undefined,
  uploadMs: number | undefined,
  firstUpdateAt: number | undefined,
  completedAt: number | undefined,
  statusTransitions: Array<{ status: JobStatus; at: number }>,
): StageTimings {
  const timings: StageTimings = {
    uploadMs: uploadMs ?? null,
    timeToFirstUpdateMs:
      uploadStartedAt != null && firstUpdateAt != null
        ? Math.round(firstUpdateAt - uploadStartedAt)
        : null,
    queuedMs: null,
    preparingMs: null,
    processingMs: null,
    totalMs:
      uploadStartedAt != null && completedAt != null
        ? Math.round(completedAt - uploadStartedAt)
        : null,
  };

  const byStatus = new Map<JobStatus, number>();
  for (const t of statusTransitions) {
    if (!byStatus.has(t.status)) {
      byStatus.set(t.status, t.at);
    }
  }

  const queuedAt = byStatus.get("queued");
  const preparingAt = byStatus.get("preparing");
  const processingAt = byStatus.get("processing");
  const completeAt = byStatus.get("complete") ?? byStatus.get("failed");

  if (queuedAt != null && preparingAt != null) {
    timings.queuedMs = Math.round(preparingAt - queuedAt);
  }
  if (preparingAt != null && processingAt != null) {
    timings.preparingMs = Math.round(processingAt - preparingAt);
  }
  if (processingAt != null && completeAt != null) {
    timings.processingMs = Math.round(completeAt - processingAt);
  }

  return timings;
}

export function transitionsFromJob(
  job: MediaJobResponse,
  seen: Map<JobStatus, number>,
  at: number,
): Array<{ status: JobStatus; at: number }> {
  const result: Array<{ status: JobStatus; at: number }> = [];
  if (!seen.has(job.status)) {
    seen.set(job.status, at);
    result.push({ status: job.status, at });
  }
  return result;
}

export function parseJobUpdatedAt(iso: string): number {
  return Date.parse(iso);
}
