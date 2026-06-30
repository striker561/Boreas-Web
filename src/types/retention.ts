export type RetentionStatus =
  | "monitoring"
  | "accessible"
  | "expired_confirmed"
  | "claim_failed"
  | "probe_error";

export interface RetentionCheck {
  at: number;
  httpStatus: number | null;
  accessible: boolean;
  error?: string;
}

export interface RetentionRecord {
  id: string;
  jobId: string;
  resultUrl: string;
  filename: string;
  completedAt: number;
  expectedExpiryAt: number;
  urlExpiresAt: number | null;
  ttlSeconds: number;
  checks: RetentionCheck[];
  lastCheckAt: number | null;
  status: RetentionStatus;
}

export interface NewRetentionRecord {
  jobId: string;
  resultUrl: string;
  filename: string;
  completedAt: number;
  ttlSeconds: number;
}
