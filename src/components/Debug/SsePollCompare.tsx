import type { BatchItem, JobStatus } from "../../types/boreas";
import { formatDuration } from "../../lib/timing";
import styles from "./SsePollCompare.module.css";

interface SsePollCompareProps {
  item: BatchItem | null;
}

const TRACKED_STATUSES: JobStatus[] = [
  "queued",
  "preparing",
  "processing",
  "complete",
  "failed",
];

export function SsePollCompare({ item }: SsePollCompareProps) {
  if (!item) {
    return (
      <section className="dev-panel">
        <h3 className="dev-heading">SSE vs Poll</h3>
        <p className="dev-empty">Select a result card to compare channels.</p>
      </section>
    );
  }

  return (
    <section className="dev-panel">
      <h3 className="dev-heading">
        SSE vs Poll · {item.meta.filename}
        <span className={styles.counts}>
          {item.pollCount} polls · {item.sseEventCount} sse
        </span>
      </h3>

      <table className={styles.compareTable}>
        <thead>
          <tr>
            <th>status</th>
            <th>SSE first (ms)</th>
            <th>poll first (ms)</th>
            <th>winner</th>
            <th>lag</th>
          </tr>
        </thead>
        <tbody>
          {TRACKED_STATUSES.map((status) => {
            const seen = item.statusFirstSeen[status];
            if (!seen?.sseAt && !seen?.pollAt) return null;

            const base = item.uploadStartedAt ?? 0;
            const sseMs =
              seen.sseAt != null ? Math.round(seen.sseAt - base) : null;
            const pollMs =
              seen.pollAt != null ? Math.round(seen.pollAt - base) : null;
            let winner = "—";
            let lag: string | null = null;

            if (sseMs != null && pollMs != null) {
              if (sseMs < pollMs) {
                winner = "SSE";
                lag = formatDuration(pollMs - sseMs);
              } else if (pollMs < sseMs) {
                winner = "poll";
                lag = formatDuration(sseMs - pollMs);
              } else {
                winner = "tie";
              }
            } else if (sseMs != null) {
              winner = "SSE only";
            } else if (pollMs != null) {
              winner = "poll only";
            }

            return (
              <tr key={status}>
                <td>{status}</td>
                <td>{sseMs != null ? formatDuration(sseMs) : "—"}</td>
                <td>{pollMs != null ? formatDuration(pollMs) : "—"}</td>
                <td className={winner === "SSE" ? styles.faster : undefined}>
                  {winner}
                </td>
                <td className={styles.lag}>{lag ? `+${lag}` : "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className={styles.logs}>
        <div>
          <div className={styles.logPanel}>
            <div className={styles.logHeader}>
              SSE events ({item.sseEvents.length})
            </div>
            {item.sseEvents.length === 0 && (
              <div className={styles.logEntry}>No SSE events yet.</div>
            )}
            {item.sseEvents.map((ev, i) => (
              <div key={i} className={styles.logEntry}>
                <span className={styles.time}>{ev.localTime}</span>{" "}
                <span className={styles.status}>{ev.status}</span>
                {ev.payload.attempts > 0 &&
                  ` · attempts=${ev.payload.attempts}`}
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className={styles.logPanel}>
            <div className={styles.logHeader}>
              poll responses ({item.pollEvents.length})
            </div>
            {item.pollEvents.length === 0 && (
              <div className={styles.logEntry}>No poll responses yet.</div>
            )}
            {item.pollEvents.map((ev, i) => (
              <div key={i} className={styles.logEntry}>
                <span className={styles.time}>{ev.localTime}</span>{" "}
                <span className={styles.status}>{ev.status}</span>
                {ev.httpStatus && ` · HTTP ${ev.httpStatus}`}
                {ev.error && ` · ${ev.error}`}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
