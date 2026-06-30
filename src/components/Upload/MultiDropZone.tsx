import { useCallback, useRef, useState } from "react";
import {
  formatBytes,
  isAcceptedImage,
  readImageMeta,
} from "../../lib/imageMeta";
import { useBatch } from "../../state/batchStore";
import styles from "./MultiDropZone.module.css";

export function MultiDropZone() {
  const { state, dispatch } = useBatch();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addFiles = useCallback(
    async (fileList: FileList | File[]) => {
      setError(null);
      const files = Array.from(fileList);
      const accepted = files.filter(isAcceptedImage);
      const rejected = files.length - accepted.length;

      if (rejected > 0) {
        setError(
          `${rejected} file(s) skipped — only PNG, JPEG, WEBP accepted.`,
        );
      }

      const entries = await Promise.all(
        accepted.map(async (file) => ({
          file,
          previewUrl: URL.createObjectURL(file),
          meta: await readImageMeta(file),
        })),
      );

      if (entries.length > 0) {
        dispatch({ type: "ADD_FILES", files: entries });
      }
    },
    [dispatch],
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragActive(false);
      if (e.dataTransfer.files.length) void addFiles(e.dataTransfer.files);
    },
    [addFiles],
  );

  return (
    <section className={styles.panel}>
      <div className={styles.heading}>upload queue</div>
      <div
        className={`${styles.dropZone} ${dragActive ? styles.dropZoneActive : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          multiple
          onChange={(e) => {
            if (e.target.files?.length) void addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <div className={styles.title}>Drop images or click to select</div>
        <div className={styles.subtitle}>
          PNG, JPEG, WEBP — max 10 MB per Boreas limit
        </div>
        {error && <div className={styles.error}>{error}</div>}
      </div>

      {state.items.length > 0 && (
        <div className={styles.queue}>
          {state.items.map((item) => (
            <div key={item.id} className={styles.queueItem}>
              <span>{item.meta.filename}</span>
              <span className={styles.queueMeta}>
                {item.meta.mimeType} · {item.meta.width}×{item.meta.height} ·{" "}
                {formatBytes(item.meta.sizeBytes)} · {item.status}
              </span>
              <button
                type="button"
                className={styles.removeBtn}
                disabled={state.isRunning}
                onClick={(e) => {
                  e.stopPropagation();
                  dispatch({ type: "REMOVE_ITEM", id: item.id });
                }}
              >
                remove
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
