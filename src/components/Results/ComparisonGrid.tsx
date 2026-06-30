import { useBatch } from "../../state/batchStore";
import { ResultCard } from "./ResultCard";
import styles from "./ComparisonGrid.module.css";

export function ComparisonGrid() {
  const { state, dispatch } = useBatch();

  if (state.items.length === 0) {
    return (
      <section className={styles.panel}>
        <div className={styles.heading}>results</div>
        <p className={styles.empty}>
          No images queued. Drop files above to compare removal across types.
        </p>
      </section>
    );
  }

  return (
    <section className={styles.panel}>
      <div className={styles.heading}>results ({state.items.length})</div>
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
