import type { BatchItem, JobStatus } from "../../types/boreas";
import { formatDuration } from "../../lib/timing";
import styles from "./StageTimeline.module.css";

const STAGES: JobStatus[] = ["queued", "preparing", "processing", "complete"];

interface StageTimelineProps {
  item: BatchItem | null;
}

export function StageTimeline({ item }: StageTimelineProps) {
  if (!item) {
    return (
      <section className={styles.panel}>
        <div className={styles.heading}>stage timeline</div>
        <p className={styles.meta}>Select a job to view stage breakdown.</p>
      </section>
    );
  }

  const timings = item.stageTimings;
  const stageMs: Record<string, number | null> = {
    queued: timings.queuedMs,
    preparing: timings.preparingMs,
    processing: timings.processingMs,
    complete:
      item.status === "complete" || item.status === "failed"
        ? timings.totalMs != null
          ? timings.totalMs -
            (timings.uploadMs ?? 0) -
            (timings.queuedMs ?? 0) -
            (timings.preparingMs ?? 0) -
            (timings.processingMs ?? 0)
          : null
        : null,
  };

  const totalStageMs =
    STAGES.reduce((sum, s) => sum + (stageMs[s] ?? 0), 0) || 1;

  const isFailed = item.status === "failed" || item.status === "error";

  return (
    <section className={styles.panel}>
      <div className={styles.heading}>
        stage timeline — {item.meta.filename}
      </div>
      <div className={styles.timeline}>
        {STAGES.map((stage) => {
          const ms = stageMs[stage];
          const width =
            ms != null && ms > 0 ? `${(ms / totalStageMs) * 100}%` : undefined;
          const className =
            stage === "complete" && isFailed
              ? styles.failed
              : (styles[stage as keyof typeof styles] ?? styles.empty);

          if (ms == null || ms <= 0) {
            if (stage === "complete" && item.status === "complete") {
              return (
                <div
                  key={stage}
                  className={`${styles.segment} ${styles.complete}`}
                  style={{ flex: 1 }}
                >
                  done
                </div>
              );
            }
            return null;
          }

          return (
            <div
              key={stage}
              className={`${styles.segment} ${className}`}
              style={{ width, minWidth: 48 }}
              title={`${stage}: ${formatDuration(ms)}`}
            >
              {stage.slice(0, 4)} {formatDuration(ms)}
            </div>
          );
        })}
        {totalStageMs <= 1 && (
          <div className={`${styles.segment} ${styles.empty}`}>waiting…</div>
        )}
      </div>
      <div className={styles.legend}>
        <LegendSwatch
          color="#71717a"
          label={`upload ${formatDuration(timings.uploadMs)}`}
        />
        <LegendSwatch
          color="#71717a"
          label={`queued ${formatDuration(timings.queuedMs)}`}
        />
        <LegendSwatch
          color="#ca8a04"
          label={`preparing ${formatDuration(timings.preparingMs)}`}
        />
        <LegendSwatch
          color="#2563eb"
          label={`processing ${formatDuration(timings.processingMs)}`}
        />
        <LegendSwatch
          color="#16a34a"
          label={`total ${formatDuration(timings.totalMs)}`}
        />
      </div>
      {item.jobId && (
        <div className={styles.meta}>
          job_id: {item.jobId}
          {item.requestId && ` · X-Request-ID: ${item.requestId}`}
          {item.job?.attempts != null && ` · attempts: ${item.job.attempts}`}
        </div>
      )}
      {item.error && (
        <div className={styles.meta} style={{ color: "#dc2626" }}>
          {item.error}
        </div>
      )}
    </section>
  );
}

function LegendSwatch({ color, label }: { color: string; label: string }) {
  return (
    <span className={styles.legendItem}>
      <span className={styles.swatch} style={{ background: color }} />
      {label}
    </span>
  );
}
