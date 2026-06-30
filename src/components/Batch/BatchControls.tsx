import type { UpdateMode } from "../../types/boreas";
import { useBatch } from "../../state/batchStore";
import { useBatchRunner } from "../../hooks/useBatchRunner";
import styles from "./BatchControls.module.css";

const UPLOAD_GAP_PRESETS = [
  { label: "No gap — 429 test", ms: 0 },
  { label: "2 seconds", ms: 2000 },
  { label: "5 seconds", ms: 5000 },
  { label: "13 seconds — safe", ms: 13000 },
] as const;

export function BatchControls() {
  const { state, dispatch } = useBatch();
  const { runBatch, canRun } = useBatchRunner();
  const matchedPreset = UPLOAD_GAP_PRESETS.find(
    (p) => p.ms === state.uploadGapMs,
  );

  return (
    <section className="dev-panel">
      <h3 className="dev-heading">Controls</h3>

      <div className={styles.toolbar}>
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
      </div>

      <div className={styles.grid}>
        <label className={styles.field}>
          <span className="dev-label">Update mode</span>
          <select
            className={`dev-select ${styles.select}`}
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
          <span className="dev-label">Poll interval (ms)</span>
          <input
            className={`dev-input ${styles.input}`}
            type="number"
            min={500}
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

        <label className={styles.field}>
          <span className="dev-label">Upload gap preset</span>
          <select
            className={`dev-select ${styles.select}`}
            value={matchedPreset ? matchedPreset.ms : "custom"}
            onChange={(e) => {
              const v = e.target.value;
              if (v !== "custom") {
                dispatch({ type: "SET_UPLOAD_GAP", ms: Number(v) });
              }
            }}
          >
            {UPLOAD_GAP_PRESETS.map((p) => (
              <option key={p.ms} value={p.ms}>
                {p.label}
              </option>
            ))}
            <option value="custom">
              {matchedPreset ? "Custom…" : `Custom (${state.uploadGapMs} ms)`}
            </option>
          </select>
        </label>

        <label className={styles.field}>
          <span className="dev-label">Upload gap (ms)</span>
          <input
            className={`dev-input ${styles.input}`}
            type="number"
            min={0}
            max={120000}
            step={500}
            value={state.uploadGapMs}
            onChange={(e) =>
              dispatch({
                type: "SET_UPLOAD_GAP",
                ms: Math.max(0, Number(e.target.value) || 0),
              })
            }
          />
        </label>
      </div>

      {state.rateLimitWarning && (
        <div className="dev-callout">{state.rateLimitWarning}</div>
      )}
      <p className="dev-hint">
        Uploads run one at a time. Set gap to 0 to hit the 5/min upload limit.
        Prefer SSE over polling for job updates.
      </p>
    </section>
  );
}
