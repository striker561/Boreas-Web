import { useMemo, useState } from "react";
import { formatDuration } from "../../lib/timing";
import { formatBytes } from "../../lib/imageMeta";
import { useBatch } from "../../state/batchStore";
import type { BatchItem } from "../../types/boreas";
import styles from "./LatencyTable.module.css";

type SortKey =
  | "filename"
  | "mimeType"
  | "sizeBytes"
  | "status"
  | "uploadMs"
  | "totalMs"
  | "pollCount"
  | "sseEventCount";

export function LatencyTable() {
  const { state, dispatch } = useBatch();
  const [sortKey, setSortKey] = useState<SortKey>("totalMs");
  const [sortAsc, setSortAsc] = useState(false);

  const sorted = useMemo(() => {
    const items = [...state.items];
    items.sort((a, b) => {
      const av = getSortValue(a, sortKey);
      const bv = getSortValue(b, sortKey);
      if (typeof av === "string" && typeof bv === "string") {
        return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return sortAsc ? Number(av) - Number(bv) : Number(bv) - Number(av);
    });
    return items;
  }, [state.items, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  if (state.items.length === 0) {
    return (
      <section className={styles.panel}>
        <div className={styles.heading}>latency</div>
        <p className={styles.empty}>No data yet.</p>
      </section>
    );
  }

  return (
    <section className={styles.panel}>
      <div className={styles.heading}>latency</div>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <SortHeader
                label="file"
                sortKey="filename"
                active={sortKey}
                asc={sortAsc}
                onSort={toggleSort}
              />
              <SortHeader
                label="type"
                sortKey="mimeType"
                active={sortKey}
                asc={sortAsc}
                onSort={toggleSort}
              />
              <SortHeader
                label="size"
                sortKey="sizeBytes"
                active={sortKey}
                asc={sortAsc}
                onSort={toggleSort}
              />
              <SortHeader
                label="status"
                sortKey="status"
                active={sortKey}
                asc={sortAsc}
                onSort={toggleSort}
              />
              <SortHeader
                label="upload"
                sortKey="uploadMs"
                active={sortKey}
                asc={sortAsc}
                onSort={toggleSort}
              />
              <th>queued</th>
              <th>preparing</th>
              <th>processing</th>
              <SortHeader
                label="total"
                sortKey="totalMs"
                active={sortKey}
                asc={sortAsc}
                onSort={toggleSort}
              />
              <SortHeader
                label="polls"
                sortKey="pollCount"
                active={sortKey}
                asc={sortAsc}
                onSort={toggleSort}
              />
              <SortHeader
                label="sse"
                sortKey="sseEventCount"
                active={sortKey}
                asc={sortAsc}
                onSort={toggleSort}
              />
            </tr>
          </thead>
          <tbody>
            {sorted.map((item) => (
              <tr
                key={item.id}
                className={
                  state.selectedId === item.id ? styles.selected : undefined
                }
                onClick={() => dispatch({ type: "SELECT_ITEM", id: item.id })}
              >
                <td>{item.meta.filename}</td>
                <td>{item.meta.mimeType.replace("image/", "")}</td>
                <td>{formatBytes(item.meta.sizeBytes)}</td>
                <td>{item.status}</td>
                <td>{formatDuration(item.stageTimings.uploadMs)}</td>
                <td>{formatDuration(item.stageTimings.queuedMs)}</td>
                <td>{formatDuration(item.stageTimings.preparingMs)}</td>
                <td>{formatDuration(item.stageTimings.processingMs)}</td>
                <td>{formatDuration(item.stageTimings.totalMs)}</td>
                <td>{item.pollCount}</td>
                <td>{item.sseEventCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function SortHeader({
  label,
  sortKey,
  active,
  asc,
  onSort,
}: {
  label: string;
  sortKey: SortKey;
  active: SortKey;
  asc: boolean;
  onSort: (key: SortKey) => void;
}) {
  return (
    <th onClick={() => onSort(sortKey)}>
      {label}
      {active === sortKey && (
        <span className={styles.sortIndicator}>{asc ? "↑" : "↓"}</span>
      )}
    </th>
  );
}

function getSortValue(item: BatchItem, key: SortKey): string | number {
  switch (key) {
    case "filename":
      return item.meta.filename;
    case "mimeType":
      return item.meta.mimeType;
    case "sizeBytes":
      return item.meta.sizeBytes;
    case "status":
      return item.status;
    case "uploadMs":
      return item.stageTimings.uploadMs ?? -1;
    case "totalMs":
      return item.stageTimings.totalMs ?? -1;
    case "pollCount":
      return item.pollCount;
    case "sseEventCount":
      return item.sseEventCount;
    default:
      return 0;
  }
}
