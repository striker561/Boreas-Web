import type { HealthReport } from "../../types/boreas";
import styles from "./HealthPanel.module.css";

interface HealthPanelProps {
  health: HealthReport | null;
}

function Kv({
  label,
  value,
  tone,
}: {
  label: string;
  value: string | number;
  tone?: "ok" | "warn" | "bad";
}) {
  return (
    <>
      <dt>{label}</dt>
      <dd className={tone ? styles[tone] : undefined}>{value}</dd>
    </>
  );
}

export function HealthPanel({ health }: HealthPanelProps) {
  if (!health) {
    return (
      <section className="dev-panel">
        <h3 className="dev-heading">Health</h3>
        <p className="dev-empty">No data — is Boreas running on :8000?</p>
      </section>
    );
  }

  return (
    <section className="dev-panel">
      <h3 className="dev-heading">Health</h3>
      <dl className="dev-kv">
        <Kv
          label="status"
          value={health.status}
          tone={health.status === "ok" ? "ok" : "warn"}
        />
        <Kv
          label="redis"
          value={health.redis.reachable ? "reachable" : "unreachable"}
          tone={health.redis.reachable ? "ok" : "bad"}
        />
        <Kv
          label="arq"
          value={health.arq.reachable ? "reachable" : "unreachable"}
          tone={health.arq.reachable ? "ok" : "bad"}
        />
        <Kv label="staged_uploads" value={health.staged_uploads} />
        {health.sse_streams && (
          <>
            <Kv
              label="sse.active_streams"
              value={health.sse_streams.active_streams}
            />
            <Kv
              label="sse.tracked_jobs"
              value={health.sse_streams.tracked_jobs}
            />
            <Kv
              label="sse.listener"
              value={
                health.sse_streams.listener_running ? "running" : "stopped"
              }
              tone={health.sse_streams.listener_running ? "ok" : "bad"}
            />
          </>
        )}
        {Object.entries(health.queue_depths).map(([name, depth]) => (
          <Kv key={name} label={`queue.${name}`} value={depth} />
        ))}
        <Kv label="workers.media" value={health.workers.media} />
        <Kv label="workers.rembg" value={health.workers.background_removal} />
        <Kv label="api_rate_limit" value={health.limits.api_rate_limit} />
        <Kv label="upload_rate_limit" value={health.limits.upload_rate_limit} />
        <Kv label="job_ttl_s" value={health.limits.job_ttl_seconds} />
        <Kv
          label="result_url_ttl_s"
          value={health.limits.result_url_ttl_seconds}
        />
        <Kv
          label="source_max_bytes"
          value={health.limits.media_source_max_bytes}
        />
      </dl>
    </section>
  );
}
