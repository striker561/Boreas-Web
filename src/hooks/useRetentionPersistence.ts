import { useEffect, useRef } from "react";
import { saveRetentionRecord } from "../lib/db";
import { runRetentionSweep } from "../lib/retention";
import { useBatch } from "../state/batchStore";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../queries/keys";

export function useRetentionPersistence(ttlSeconds: number) {
  const { state } = useBatch();
  const savedRef = useRef<Set<string>>(new Set());
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!ttlSeconds) return;

    for (const item of state.items) {
      if (item.status !== "complete") continue;
      if (!item.jobId || !item.job?.result_url) continue;
      if (savedRef.current.has(item.jobId)) continue;

      savedRef.current.add(item.jobId);
      void saveRetentionRecord({
        jobId: item.jobId,
        resultUrl: item.job.result_url,
        filename: item.meta.filename,
        completedAt: Date.parse(item.job.updated_at) || Date.now(),
        ttlSeconds,
      }).then(() => {
        void queryClient.invalidateQueries({ queryKey: queryKeys.retention });
      });
    }
  }, [state.items, ttlSeconds, queryClient]);
}

export function useRetentionAutoProbe(enabled: boolean) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!enabled) return;

    const probe = () => {
      void runRetentionSweep().then(() => {
        void queryClient.invalidateQueries({ queryKey: queryKeys.retention });
      });
    };

    probe();
    const timer = setInterval(probe, 5 * 60_000);
    return () => clearInterval(timer);
  }, [enabled, queryClient]);
}
