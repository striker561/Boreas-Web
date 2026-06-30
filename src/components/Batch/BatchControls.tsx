import type { UpdateMode } from "../../types/boreas";
import { useBatch } from "../../state/batchStore";
import { useBatchRunner } from "../../hooks/useBatchRunner";
import styles from "./BatchControls.module.css";

export function BatchControls() {
  const { state, dispatch } = useBatch();
  const { runBatch, canRun } = useBatchRunner();

  return (
    <section className={styles.panel}>
      <div className={styles.heading}>batch controls</div>
      <div className={styles.row}>
        <button
          type="button"
          className={styles.btnPrimary}
          disabled={!canRun}
          onClick={() => void runBatch()}
        >
          {state.isRunning ? "running…" : "run batch"}
        </button>
        <button
          type="button"
          className={styles.btn}
          disabled={state.items.length === 0 || state.isRunning}
          onClick={() => dispatch({ type: "CLEAR_ALL" })}
        >
          clear all
        </button>
        <div className={styles.field}>
          <label htmlFor="update-mode">update mode</label>
          <select
            id="update-mode"
            value={state.updateMode}
            onChange={(e) =>
              dispatch({
                type: "SET_UPDATE_MODE",
                mode: e.target.value as UpdateMode,
              })
            }
          >
            <option value="both">both (SSE + poll)</option>
            <option value="sse">SSE only</option>
            <option value="poll">poll only</option>
          </select>
        </div>
        <div className={styles.field}>
          <label htmlFor="poll-interval">poll interval (ms)</label>
          <input
            id="poll-interval"
            type="number"
            min={2000}
            max={10000}
            step={500}
            value={state.pollIntervalMs}
            onChange={(e) =>
              dispatch({
                type: "SET_POLL_INTERVAL",
                ms: Number(e.target.value) || 3000,
              })
            }
          />
        </div>
      </div>
      {state.rateLimitWarning && (
        <div className={styles.warning}>{state.rateLimitWarning}</div>
      )}
      <p className={styles.hint}>
        Uploads run sequentially (~13s gap) to stay under 5/min limit. SSE
        preferred over polling for job updates.
      </p>
    </section>
  );
}
