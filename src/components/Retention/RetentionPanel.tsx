import {
  useClearRetentionRecords,
  useDeleteRetentionRecord,
  useRetentionRecords,
  useRetentionSweep,
} from "../../queries/retention";
import { formatExpiryCountdown } from "../../lib/retention";
import type { RetentionRecord, RetentionStatus } from "../../types/retention";
import styles from "./RetentionPanel.module.css";

interface RetentionPanelProps {
  ttlSeconds: number;
}

const STATUS_LABEL: Record<RetentionStatus, string> = {
  monitoring: "monitoring",
  accessible: "accessible",
  expired_confirmed: "expired (confirmed)",
  claim_failed: "claim failed — still accessible",
  probe_error: "probe error",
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

  return (
    <section className={styles.panel}>
      <div className={styles.heading}>result URL retention validation</div>
      <p className={styles.intro}>
        Completed jobs are saved to IndexedDB with their presigned result URL.
        Probes run every 5 minutes (Range GET) to verify Boreas deletes results
        after <strong>{ttlSeconds}s</strong> ({Math.round(ttlSeconds / 60)}{" "}
        min). A record marked <em>expired (confirmed)</em> means the URL
        returned non-2xx after the expected expiry window — validating the
        lifecycle claim.
      </p>

      <div className={styles.summary}>
        <span className={styles.summaryItem}>tracking: {records.length}</span>
        <span className={styles.summaryItem}>monitoring: {monitoring}</span>
        <span className={styles.summaryItem}>
          confirmed expired: {confirmed}
        </span>
        <span className={styles.summaryItem}>claim failed: {failed}</span>
      </div>

      <div className={styles.toolbar}>
        <button
          type="button"
          className={styles.btn}
          disabled={sweep.isPending || records.length === 0}
          onClick={() => sweep.mutate()}
        >
          {sweep.isPending ? "probing…" : "probe all now"}
        </button>
        <button
          type="button"
          className={styles.btn}
          disabled={clear.isPending || records.length === 0}
          onClick={() => {
            if (window.confirm("Clear all retention records from IndexedDB?"))
              clear.mutate();
          }}
        >
          clear IndexedDB
        </button>
      </div>

      {isLoading && <p className={styles.empty}>Loading IndexedDB…</p>}
      {!isLoading && records.length === 0 && (
        <p className={styles.empty}>
          No records yet. Complete a job on the workbench — result URLs are
          persisted automatically.
        </p>
      )}

      {records.length > 0 && (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>filename</th>
                <th>job_id</th>
                <th>completed</th>
                <th>expires in</th>
                <th>status</th>
                <th>checks</th>
                <th>result_url</th>
                <th></th>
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

  return (
    <tr>
      <td>{record.filename}</td>
      <td>{record.jobId.slice(0, 8)}…</td>
      <td>{new Date(record.completedAt).toLocaleString()}</td>
      <td>{formatExpiryCountdown(record.expectedExpiryAt)}</td>
      <td className={statusClass(record.status)}>
        {STATUS_LABEL[record.status]}
      </td>
      <td>
        <ul className={styles.checkList}>
          {lastChecks.length === 0 && <li>—</li>}
          {lastChecks.map((c, i) => (
            <li key={i}>
              {new Date(c.at).toLocaleTimeString()} {c.httpStatus ?? "ERR"}{" "}
              {c.accessible ? "ok" : "gone"}
            </li>
          ))}
        </ul>
      </td>
      <td>
        <a
          className={styles.url}
          href={record.resultUrl}
          target="_blank"
          rel="noreferrer"
          title={record.resultUrl}
        >
          {record.resultUrl}
        </a>
      </td>
      <td>
        <button
          type="button"
          className={styles.btn}
          disabled={deleting}
          onClick={onDelete}
        >
          remove
        </button>
      </td>
    </tr>
  );
}
