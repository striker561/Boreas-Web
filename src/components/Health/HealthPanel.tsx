import type { HealthReport } from "../../types/boreas";
import styles from "./HealthPanel.module.css";

interface HealthPanelProps {
  health: HealthReport | null;
}

export function HealthPanel({ health }: HealthPanelProps) {
  if (!health) {
    return (
      <section className={styles.panel}>
        <div className={styles.heading}>health</div>
        <p className={styles.empty}>
          No health data — check Boreas is running on port 8000.
        </p>
      </section>
    );
  }

  const queueEntries = Object.entries(health.queue_depths);

  return (
    <section className={styles.panel}>
      <div className={styles.heading}>health</div>
      <div className={styles.grid}>
        <span className={styles.label}>status</span>
        <span
          className={`${styles.value} ${health.status === "ok" ? styles.ok : styles.degraded}`}
        >
          {health.status}
        </span>

        <span className={styles.label}>redis</span>
        <span
          className={`${styles.value} ${health.redis.reachable ? styles.ok : styles.bad}`}
        >
          {health.redis.reachable ? "reachable" : "unreachable"}
        </span>

        <span className={styles.label}>arq</span>
        <span
          className={`${styles.value} ${health.arq.reachable ? styles.ok : styles.bad}`}
        >
          {health.arq.reachable ? "reachable" : "unreachable"}
        </span>

        <span className={styles.label}>staged_uploads</span>
        <span className={styles.value}>{health.staged_uploads}</span>

        {queueEntries.map(([name, depth]) => (
          <div key={name} style={{ display: "contents" }}>
            <span className={styles.label}>queue_depth ({name})</span>
            <span className={styles.value}>{depth}</span>
          </div>
        ))}

        <span className={styles.label}>workers.media</span>
        <span className={styles.value}>{health.workers.media}</span>

        <span className={styles.label}>workers.background_removal</span>
        <span className={styles.value}>
          {health.workers.background_removal}
        </span>

        <span className={styles.label}>api_rate_limit</span>
        <span className={styles.value}>{health.limits.api_rate_limit}</span>

        <span className={styles.label}>upload_rate_limit</span>
        <span className={styles.value}>{health.limits.upload_rate_limit}</span>

        <span className={styles.label}>job_ttl_seconds</span>
        <span className={styles.value}>{health.limits.job_ttl_seconds}</span>

        <span className={styles.label}>result_url_ttl_seconds</span>
        <span className={styles.value}>
          {health.limits.result_url_ttl_seconds}
        </span>

        <span className={styles.label}>media_source_max_bytes</span>
        <span className={styles.value}>
          {health.limits.media_source_max_bytes}
        </span>
      </div>
    </section>
  );
}
