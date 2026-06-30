export type JobStatus =
  | "queued"
  | "preparing"
  | "processing"
  | "complete"
  | "failed";

export type UpdateMode = "both" | "sse" | "poll";

export type BatchItemStatus =
  | "pending"
  | "uploading"
  | JobStatus
  | "expired"
  | "error";

export interface APIResponse<T> {
  msg: string;
  data: T | null;
}

export interface ValidationIssue {
  loc: string;
  msg: string;
  type: string;
}

export interface APIErrorResponse {
  msg: string;
  errors: ValidationIssue[] | Record<string, unknown> | [];
}

export interface MediaJobQueuedResponse {
  job_id: string;
  status: "queued";
}

export interface MediaJobResponse {
  job_id: string;
  status: JobStatus;
  result_url: string | null;
  error: string | null;
  attempts: number;
  created_at: string;
  updated_at: string;
}

export interface HealthStatusPayload {
  status: "ok";
}

export interface HealthDependencyStatus {
  reachable: boolean;
}

export interface HealthWorkers {
  media: number;
  background_removal: number;
}

export interface HealthSseStreams {
  active_streams: number;
  tracked_jobs: number;
  listener_running: boolean;
}

export interface HealthLimits {
  api_rate_limit: string;
  upload_rate_limit: string;
  job_ttl_seconds: number;
  result_url_ttl_seconds: number;
  media_source_max_bytes: number;
}

export interface HealthReport {
  status: "ok" | "degraded";
  redis: HealthDependencyStatus;
  arq: HealthDependencyStatus;
  queue_depths: Record<string, number>;
  staged_uploads: number;
  sse_streams?: HealthSseStreams;
  workers: HealthWorkers;
  limits: HealthLimits;
}

export interface ImageMeta {
  filename: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
}

export interface SseEventLog {
  at: number;
  localTime: string;
  payload: MediaJobResponse;
  status: JobStatus;
}

export interface PollEventLog {
  at: number;
  localTime: string;
  payload: MediaJobResponse | null;
  status: JobStatus | "not_found" | "error";
  httpStatus?: number;
  error?: string;
}

export interface StageTimings {
  uploadMs: number | null;
  timeToFirstUpdateMs: number | null;
  queuedMs: number | null;
  preparingMs: number | null;
  processingMs: number | null;
  totalMs: number | null;
}

export interface BatchItem {
  id: string;
  file: File;
  previewUrl: string;
  meta: ImageMeta;
  jobId?: string;
  status: BatchItemStatus;
  job?: MediaJobResponse;
  uploadMs?: number;
  requestId?: string;
  uploadStartedAt?: number;
  completedAt?: number;
  error?: string;
  sseEvents: SseEventLog[];
  pollEvents: PollEventLog[];
  pollCount: number;
  sseEventCount: number;
  stageTimings: StageTimings;
  statusFirstSeen: Partial<
    Record<JobStatus, { sseAt?: number; pollAt?: number }>
  >;
}

export interface BatchState {
  items: BatchItem[];
  selectedId: string | null;
  updateMode: UpdateMode;
  pollIntervalMs: number;
  uploadGapMs: number;
  isRunning: boolean;
  rateLimitWarning: string | null;
}

export type BatchAction =
  | {
      type: "ADD_FILES";
      files: Array<{ file: File; previewUrl: string; meta: ImageMeta }>;
    }
  | { type: "REMOVE_ITEM"; id: string }
  | { type: "CLEAR_ALL" }
  | { type: "SELECT_ITEM"; id: string | null }
  | { type: "SET_UPDATE_MODE"; mode: UpdateMode }
  | { type: "SET_POLL_INTERVAL"; ms: number }
  | { type: "SET_UPLOAD_GAP"; ms: number }
  | { type: "SET_RUNNING"; running: boolean }
  | { type: "SET_RATE_LIMIT_WARNING"; warning: string | null }
  | { type: "ITEM_UPLOAD_START"; id: string; startedAt: number }
  | {
      type: "ITEM_UPLOAD_SUCCESS";
      id: string;
      jobId: string;
      uploadMs: number;
      requestId: string | null;
    }
  | { type: "ITEM_UPLOAD_ERROR"; id: string; error: string }
  | { type: "ITEM_TRACKER_UPDATE"; id: string; update: TrackerUpdate };

export interface TrackerUpdate {
  job?: MediaJobResponse;
  status?: BatchItemStatus;
  sseEvent?: SseEventLog;
  pollEvent?: PollEventLog;
  completedAt?: number;
  error?: string;
  statusFirstSeen?: Partial<
    Record<JobStatus, { sseAt?: number; pollAt?: number }>
  >;
  stageTimings?: Partial<StageTimings>;
}
