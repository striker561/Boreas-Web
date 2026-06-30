import {
  useClearRetentionRecords,
  useDeleteRetentionRecord,
  useRetentionRecords,
  useRetentionSweep,
} from "../../queries/retention";
import { formatExpiryCountdown, formatProbeCheck } from "../../lib/retention";
import type { RetentionRecord, RetentionStatus } from "../../types/retention";
import styles from "./RetentionPanel.module.css";

interface RetentionPanelProps {
  ttlSeconds: number;
}

const STATUS_LABEL: Record<RetentionStatus, string> = {
  monitoring: "monitoring",
  accessible: "accessible",
  expired_confirmed: "expired",
  claim_failed: "claim failed",
  probe_error: "CORS blocked",
};

function statusClass(status: RetentionStatus): string {
  switch (status) {
    case "monitoring":
      return styles.statusMonitoring;
    case "accessible":
      return styles.statusAccessible;
    case "expired_confirmed":
      return styles.statusExpired;
    case "claim_failed":
      return styles.statusFailed;
    case "probe_error":
      return styles.statusError;
  }
}

function fmtCompactDate(ms: number): string {
  if (!Number.isFinite(ms) || ms < 1_000_000_000_000) return "—";
  return new Date(ms).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function RetentionPanel({ ttlSeconds }: RetentionPanelProps) {
  const { data: records = [], isLoading } = useRetentionRecords();
  const sweep = useRetentionSweep();
  const remove = useDeleteRetentionRecord();
  const clear = useClearRetentionRecords();

  const confirmed = records.filter(
    (r) => r.status === "expired_confirmed",
  ).length;
  const failed = records.filter((r) => r.status === "claim_failed").length;
  const monitoring = records.filter(
    (r) => r.status === "monitoring" || r.status === "accessible",
  ).length;
  const corsBlocked = records.filter((r) => r.status === "probe_error").length;

  return (
    <section className="dev-panel">
      <h3 className="dev-heading">Retention</h3>
      <p className={styles.intro}>
        Completed jobs are saved to IndexedDB. Expiry is read from the presigned
        URL (<code>X-Amz-Date</code> + <code>X-Amz-Expires</code>, typically{" "}
        {ttlSeconds}s). Browser probes to R2 often fail with{" "}
        <strong>CORS</strong> — open the result link in a new tab to verify
        manually, or add CORS rules on the bucket.
      </p>

      <div className={styles.summary}>
        <span className={styles.summaryItem}>tracking: {records.length}</span>
        <span className={styles.summaryItem}>monitoring: {monitoring}</span>
        <span className={styles.summaryItem}>
          confirmed expired: {confirmed}
        </span>
        <span className={styles.summaryItem}>claim failed: {failed}</span>
        <span className={styles.summaryItem}>CORS blocked: {corsBlocked}</span>
      </div>

      <div className={styles.toolbar}>
        <button
          type="button"
          className="dev-btn"
          disabled={sweep.isPending || records.length === 0}
          onClick={() => sweep.mutate()}
        >
          {sweep.isPending ? "Probing…" : "Probe all"}
        </button>
        <button
          type="button"
          className="dev-btn"
          disabled={clear.isPending || records.length === 0}
          onClick={() => {
            if (window.confirm("Clear all retention records from IndexedDB?"))
              clear.mutate();
          }}
        >
          Clear IndexedDB
        </button>
      </div>

      {isLoading && <p className="dev-empty">Loading IndexedDB…</p>}
      {!isLoading && records.length === 0 && (
        <p className="dev-empty">
          No records yet. Complete a job on the workbench — result URLs are
          persisted automatically.
        </p>
      )}

      {records.length > 0 && (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.colFile}>File</th>
                <th className={styles.colExpiry}>Expiry</th>
                <th className={styles.colStatus}>Status</th>
                <th className={styles.colProbes}>Probes</th>
                <th className={styles.colActions}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {records.map((record) => (
                <RetentionRow
                  key={record.id}
                  record={record}
                  onDelete={() => remove.mutate(record.id)}
                  deleting={remove.isPending}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function RetentionRow({
  record,
  onDelete,
  deleting,
}: {
  record: RetentionRecord;
  onDelete: () => void;
  deleting: boolean;
}) {
  const lastChecks = record.checks.slice(-3);
  const expiresAt = record.urlExpiresAt ?? record.expectedExpiryAt;
  const countdown = formatExpiryCountdown(expiresAt);
  const pastExpiry = countdown === "past expiry";

  return (
    <tr>
      <td>
        <div className={styles.cellPrimary} title={record.filename}>
          {record.filename}
        </div>
        <div className={styles.cellSecondary}>{record.jobId.slice(0, 8)}…</div>
      </td>
      <td>
        <div
          className={`${styles.cellPrimary} ${pastExpiry ? styles.countdownPast : styles.countdown}`}
        >
          {countdown}
        </div>
        <div className={styles.cellSecondary}>
          url {fmtCompactDate(expiresAt)}
        </div>
        <div className={styles.cellSecondary}>
          done {fmtCompactDate(record.completedAt)}
        </div>
      </td>
      <td>
        <span className={`${styles.statusBadge} ${statusClass(record.status)}`}>
          {STATUS_LABEL[record.status]}
        </span>
      </td>
      <td>
        <ul className={styles.probeList}>
          {lastChecks.length === 0 && (
            <li className={styles.probeEmpty}>no probes yet</li>
          )}
          {lastChecks.map((c, i) => (
            <li key={i}>
              <span className={styles.probeTime}>
                {new Date(c.at).toLocaleTimeString(undefined, {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                })}
              </span>
              <span className={styles.probeResult}>{formatProbeCheck(c)}</span>
            </li>
          ))}
        </ul>
      </td>
      <td>
        <div className={styles.actions}>
          <a
            className={styles.linkBtn}
            href={record.resultUrl}
            target="_blank"
            rel="noreferrer"
            title={record.resultUrl}
          >
            open
          </a>
          <button
            type="button"
            className={styles.removeBtn}
            disabled={deleting}
            onClick={onDelete}
          >
            remove
          </button>
        </div>
      </td>
    </tr>
  );
}
