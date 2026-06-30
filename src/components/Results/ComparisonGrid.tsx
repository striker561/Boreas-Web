import { useBatch } from "../../state/batchStore";
import { ResultCard } from "./ResultCard";
import styles from "./ComparisonGrid.module.css";

export function ComparisonGrid() {
  const { state, dispatch } = useBatch();

  if (state.items.length === 0) {
    return (
      <section className="dev-panel">
        <h3 className="dev-heading">Results</h3>
        <p className="dev-empty">
          Drop images above to compare removal across types.
        </p>
      </section>
    );
  }

  return (
    <section className="dev-panel">
      <h3 className="dev-heading">Results ({state.items.length})</h3>
      <div className={styles.grid}>
        {state.items.map((item) => (
          <ResultCard
            key={item.id}
            item={item}
            selected={state.selectedId === item.id}
            onSelect={() => dispatch({ type: "SELECT_ITEM", id: item.id })}
          />
        ))}
      </div>
    </section>
  );
}
