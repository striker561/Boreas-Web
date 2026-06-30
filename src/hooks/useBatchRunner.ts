import { useCallback, useRef } from "react";
import { BoreasError } from "../api/client";
import { createBoreasJob } from "../api/jobs";
import { useBatch } from "../state/batchStore";

export function useBatchRunner() {
  const { state, dispatch } = useBatch();
  const runningRef = useRef(false);

  const runBatch = useCallback(async () => {
    if (runningRef.current || state.isRunning) return;
    runningRef.current = true;
    dispatch({ type: "SET_RUNNING", running: true });
    dispatch({ type: "SET_RATE_LIMIT_WARNING", warning: null });

    const pending = state.items.filter((i) => i.status === "pending");
    let totalPolls = state.items.reduce((sum, i) => sum + i.pollCount, 0);

    for (let index = 0; index < pending.length; index++) {
      const item = pending[index]!;
      if (index > 0 && state.uploadGapMs > 0) {
        await sleep(state.uploadGapMs);
      }

      const startedAt = performance.now();
      dispatch({ type: "ITEM_UPLOAD_START", id: item.id, startedAt });

      try {
        const { data, requestId, uploadMs } = await createBoreasJob(item.file);
        dispatch({
          type: "ITEM_UPLOAD_SUCCESS",
          id: item.id,
          jobId: data.job_id,
          uploadMs,
          requestId,
        });
        if (!state.selectedId) {
          dispatch({ type: "SELECT_ITEM", id: item.id });
        }
      } catch (err) {
        const message =
          err instanceof BoreasError
            ? formatBoreasError(err)
            : err instanceof Error
              ? err.message
              : "Upload failed";
        dispatch({ type: "ITEM_UPLOAD_ERROR", id: item.id, error: message });
        if (err instanceof BoreasError && err.status === 429) {
          dispatch({
            type: "SET_RATE_LIMIT_WARNING",
            warning: "Upload rate limit hit (5/min). Wait before retrying.",
          });
          break;
        }
      }
    }

    runningRef.current = false;
    dispatch({ type: "SET_RUNNING", running: false });

    const pollBudget = state.items.length * 20;
    if (totalPolls > pollBudget * 0.8) {
      dispatch({
        type: "SET_RATE_LIMIT_WARNING",
        warning: `High poll count (${totalPolls}). Boreas limits reads to 5/min — prefer SSE.`,
      });
    }
  }, [
    state.items,
    state.isRunning,
    state.selectedId,
    state.uploadGapMs,
    dispatch,
  ]);

  return {
    runBatch,
    canRun: state.items.some((i) => i.status === "pending") && !state.isRunning,
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatBoreasError(err: BoreasError): string {
  if (Array.isArray(err.errors) && err.errors.length > 0) {
    const first = err.errors[0];
    if (
      first &&
      typeof first === "object" &&
      "loc" in first &&
      "msg" in first
    ) {
      return `${err.message}: ${String(first.loc)} — ${String(first.msg)}`;
    }
  }
  return err.message;
}
