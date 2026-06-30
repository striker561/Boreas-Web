import type { BatchItem } from "../../types/boreas";
import { formatDuration } from "../../lib/timing";
import styles from "./ComparisonGrid.module.css";

interface ResultCardProps {
  item: BatchItem;
  selected: boolean;
  onSelect: () => void;
}

function statusBadgeClass(status: BatchItem["status"]): string {
  switch (status) {
    case "complete":
      return styles.badgeComplete;
    case "processing":
    case "preparing":
    case "queued":
    case "uploading":
      return styles.badgeProcessing;
    case "failed":
    case "error":
    case "expired":
      return styles.badgeFailed;
    default:
      return styles.badgeDefault;
  }
}

export function ResultCard({ item, selected, onSelect }: ResultCardProps) {
  return (
    <article
      className={`${styles.card} ${selected ? styles.cardSelected : ""}`}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter") onSelect();
      }}
      role="button"
      tabIndex={0}
    >
      <div className={styles.header}>
        <span className={styles.filename} title={item.meta.filename}>
          {item.meta.filename}
        </span>
        <span className={`${styles.badge} ${statusBadgeClass(item.status)}`}>
          {item.status}
        </span>
      </div>
      <div className={styles.previews}>
        <div className={styles.previewCell}>
          <span className={styles.label}>src</span>
          <img src={item.previewUrl} alt={`Source: ${item.meta.filename}`} />
        </div>
        <div className={`${styles.previewCell} ${styles.checkerboard}`}>
          <span className={styles.label}>result</span>
          {item.job?.result_url ? (
            <img
              src={item.job.result_url}
              alt={`Result: ${item.meta.filename}`}
            />
          ) : (
            <span className={styles.pending}>pending</span>
          )}
        </div>
      </div>
      <div className={styles.footer}>
        <span>{item.meta.mimeType}</span>
        <span>{formatDuration(item.stageTimings.totalMs)}</span>
      </div>
    </article>
  );
}
