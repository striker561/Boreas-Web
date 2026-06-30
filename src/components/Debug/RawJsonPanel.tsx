import { useState } from "react";
import type { BatchItem } from "../../types/boreas";
import styles from "./RawJsonPanel.module.css";

interface RawJsonPanelProps {
  item: BatchItem | null;
}

type Tab = "job" | "lastSse" | "lastPoll";

export function RawJsonPanel({ item }: RawJsonPanelProps) {
  const [tab, setTab] = useState<Tab>("job");

  if (!item) {
    return (
      <section className="dev-panel">
        <h3 className="dev-heading">JSON</h3>
        <p className="dev-empty">Select a result card to inspect payloads.</p>
      </section>
    );
  }

  const lastSse = item.sseEvents[item.sseEvents.length - 1]?.payload;
  const lastPoll = item.pollEvents[item.pollEvents.length - 1]?.payload;

  const payload =
    tab === "job"
      ? (item.job ?? {
          job_id: item.jobId,
          status: item.status,
          note: "No job snapshot yet",
        })
      : tab === "lastSse"
        ? (lastSse ?? { note: "No SSE payload yet" })
        : (lastPoll ??
          item.pollEvents[item.pollEvents.length - 1] ?? {
            note: "No poll payload yet",
          });

  return (
    <section className="dev-panel">
      <h3 className="dev-heading">JSON · {item.meta.filename}</h3>
      <div className={styles.tabs}>
        <button
          type="button"
          className={tab === "job" ? styles.tabActive : styles.tab}
          onClick={() => setTab("job")}
        >
          job snapshot
        </button>
        <button
          type="button"
          className={tab === "lastSse" ? styles.tabActive : styles.tab}
          onClick={() => setTab("lastSse")}
        >
          last SSE
        </button>
        <button
          type="button"
          className={tab === "lastPoll" ? styles.tabActive : styles.tab}
          onClick={() => setTab("lastPoll")}
        >
          last poll
        </button>
      </div>
      <pre className={styles.pre}>{JSON.stringify(payload, null, 2)}</pre>
    </section>
  );
}
