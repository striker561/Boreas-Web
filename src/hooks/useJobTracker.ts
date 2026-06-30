import { useEffect, useRef } from "react";
import { trackJob } from "../lib/jobTracker";
import { useBatch } from "../state/batchStore";

export function useActiveJobTrackers() {
  const { state, dispatch } = useBatch();
  const cleanupsRef = useRef<Map<string, () => void>>(new Map());

  useEffect(() => {
    const activeIds = new Set<string>();

    for (const item of state.items) {
      if (!item.jobId || item.status === "error" || item.status === "expired")
        continue;
      if (item.status === "complete" || item.status === "failed") continue;
      if (item.completedAt != null) continue;

      activeIds.add(item.id);

      if (cleanupsRef.current.has(item.id)) continue;

      const cleanup = trackJob({
        jobId: item.jobId,
        uploadStartedAt: item.uploadStartedAt ?? performance.now(),
        uploadMs: item.uploadMs ?? 0,
        mode: state.updateMode,
        pollIntervalMs: state.pollIntervalMs,
        onUpdate: (update) => {
          dispatch({ type: "ITEM_TRACKER_UPDATE", id: item.id, update });
        },
      });

      cleanupsRef.current.set(item.id, cleanup);
    }

    for (const [id, cleanup] of cleanupsRef.current) {
      if (!activeIds.has(id)) {
        cleanup();
        cleanupsRef.current.delete(id);
      }
    }
  }, [state.items, state.updateMode, state.pollIntervalMs, dispatch]);

  useEffect(() => {
    return () => {
      const cleanups = cleanupsRef.current;
      for (const cleanup of cleanups.values()) cleanup();
      cleanups.clear();
    };
  }, []);
}
