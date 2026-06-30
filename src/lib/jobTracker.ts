import { apiUrl } from "../api/client";
import { BoreasError } from "../api/client";
import { getBoreasJob } from "../api/jobs";
import {
  computeStageTimings,
  formatLocalTime,
  transitionsFromJob,
} from "../lib/timing";
import type {
  JobStatus,
  MediaJobResponse,
  PollEventLog,
  SseEventLog,
  TrackerUpdate,
  UpdateMode,
} from "../types/boreas";

export interface JobTrackerOptions {
  jobId: string;
  uploadStartedAt: number;
  uploadMs: number;
  mode: UpdateMode;
  pollIntervalMs: number;
  onUpdate: (update: TrackerUpdate) => void;
}

export function trackJob(options: JobTrackerOptions): () => void {
  const { jobId, uploadStartedAt, uploadMs, mode, pollIntervalMs, onUpdate } =
    options;

  let stopped = false;
  let pollTimer: ReturnType<typeof setInterval> | null = null;
  let eventSource: EventSource | null = null;

  const statusSeen = new Map<JobStatus, number>();
  const statusFirstSeen: Partial<
    Record<JobStatus, { sseAt?: number; pollAt?: number }>
  > = {};
  const transitions: Array<{ status: JobStatus; at: number }> = [];
  let firstUpdateAt: number | undefined;
  let completedAt: number | undefined;
  let latestJob: MediaJobResponse | undefined;

  const emitTimings = () => {
    onUpdate({
      stageTimings: computeStageTimings(
        uploadStartedAt,
        uploadMs,
        firstUpdateAt,
        completedAt,
        transitions,
      ),
      statusFirstSeen: { ...statusFirstSeen },
    });
  };

  const recordTransition = (
    job: MediaJobResponse,
    at: number,
    channel: "sse" | "poll",
  ) => {
    latestJob = job;
    if (firstUpdateAt == null) firstUpdateAt = at;

    const newTransitions = transitionsFromJob(job, statusSeen, at);
    transitions.push(...newTransitions);

    if (!statusFirstSeen[job.status]) {
      statusFirstSeen[job.status] = {};
    }
    const entry = statusFirstSeen[job.status]!;
    if (channel === "sse" && entry.sseAt == null) entry.sseAt = at;
    if (channel === "poll" && entry.pollAt == null) entry.pollAt = at;

    onUpdate({
      job,
      status: job.status,
      statusFirstSeen: { ...statusFirstSeen },
    });

    if (job.status === "complete" || job.status === "failed") {
      completedAt = at;
      onUpdate({ completedAt: at });
      emitTimings();
      cleanup();
    } else {
      emitTimings();
    }
  };

  const handleSseMessage = (event: MessageEvent<string>) => {
    if (stopped) return;
    const at = performance.now();
    const payload = JSON.parse(event.data) as MediaJobResponse;
    const sseEvent: SseEventLog = {
      at,
      localTime: formatLocalTime(Date.now()),
      payload,
      status: payload.status,
    };
    onUpdate({ sseEvent });
    recordTransition(payload, at, "sse");
  };

  const pollOnce = async () => {
    if (stopped) return;
    const at = performance.now();
    try {
      const { data } = await getBoreasJob(jobId);
      const pollEvent: PollEventLog = {
        at,
        localTime: formatLocalTime(Date.now()),
        payload: data,
        status: data.status,
      };
      onUpdate({ pollEvent });
      recordTransition(data, at, "poll");
    } catch (err) {
      const pollEvent: PollEventLog = {
        at,
        localTime: formatLocalTime(Date.now()),
        payload: latestJob ?? null,
        status:
          err instanceof BoreasError && err.status === 404
            ? "not_found"
            : "error",
        httpStatus: err instanceof BoreasError ? err.status : undefined,
        error: err instanceof Error ? err.message : "Poll failed",
      };
      onUpdate({ pollEvent });
      if (err instanceof BoreasError && err.status === 404) {
        onUpdate({
          status: "expired",
          error: "Job not found (expired from Redis)",
        });
        cleanup();
      }
    }
  };

  const cleanup = () => {
    if (stopped) return;
    stopped = true;
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    if (eventSource) {
      eventSource.close();
      eventSource = null;
    }
  };

  if (mode === "both" || mode === "sse") {
    eventSource = new EventSource(apiUrl(`/v1/media/jobs/${jobId}/stream`));
    eventSource.onmessage = handleSseMessage;
    eventSource.onerror = () => {
      if (
        !stopped &&
        (mode === "sse" ||
          latestJob?.status === "complete" ||
          latestJob?.status === "failed")
      ) {
        eventSource?.close();
        eventSource = null;
      }
    };
  }

  if (mode === "both" || mode === "poll") {
    void pollOnce();
    pollTimer = setInterval(() => void pollOnce(), pollIntervalMs);
  }

  return cleanup;
}
