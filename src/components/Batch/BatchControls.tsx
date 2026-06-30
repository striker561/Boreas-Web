import type { UpdateMode } from "../../types/boreas";
import { useBatch } from "../../state/batchStore";
import { useBatchRunner } from "../../hooks/useBatchRunner";
import styles from "./BatchControls.module.css";

export function BatchControls() {
  const { state, dispatch } = useBatch();
  const { runBatch, canRun } = useBatchRunner();

  return (
    <section className="dev-panel">
      <h3 className="dev-heading">Controls</h3>
      <div className={styles.row}>
        <button
          type="button"
          className="dev-btn-primary"
          disabled={!canRun}
          onClick={() => void runBatch()}
        >
          {state.isRunning ? "Running…" : "Run batch"}
        </button>
        <button
          type="button"
          className="dev-btn"
          disabled={state.items.length === 0 || state.isRunning}
          onClick={() => dispatch({ type: "CLEAR_ALL" })}
        >
          Clear
        </button>
        <label className={styles.field}>
          <span className="dev-label">Mode</span>
          <select
            className="dev-select"
            value={state.updateMode}
            onChange={(e) =>
              dispatch({
                type: "SET_UPDATE_MODE",
                mode: e.target.value as UpdateMode,
              })
            }
          >
            <option value="both">SSE + poll</option>
            <option value="sse">SSE only</option>
            <option value="poll">Poll only</option>
          </select>
        </label>
        <label className={styles.field}>
          <span className="dev-label">Poll ms</span>
          <input
            className="dev-input"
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
        </label>
      </div>
      {state.rateLimitWarning && (
        <div className="dev-callout">{state.rateLimitWarning}</div>
      )}
      <p className="dev-hint">
        Sequential uploads (~13s gap). 5 req/min limit. Prefer SSE over polling.
      </p>
    </section>
  );
}
