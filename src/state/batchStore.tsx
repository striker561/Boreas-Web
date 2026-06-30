import { createContext, useContext, useReducer, type ReactNode } from "react";
import type {
  BatchAction,
  BatchItem,
  BatchState,
  ImageMeta,
  StageTimings,
  TrackerUpdate,
} from "../types/boreas";

const emptyTimings = (): StageTimings => ({
  uploadMs: null,
  timeToFirstUpdateMs: null,
  queuedMs: null,
  preparingMs: null,
  processingMs: null,
  totalMs: null,
});

function createItem(
  file: File,
  previewUrl: string,
  meta: ImageMeta,
): BatchItem {
  return {
    id: crypto.randomUUID(),
    file,
    previewUrl,
    meta,
    status: "pending",
    sseEvents: [],
    pollEvents: [],
    pollCount: 0,
    sseEventCount: 0,
    stageTimings: emptyTimings(),
    statusFirstSeen: {},
  };
}

function applyTrackerUpdate(item: BatchItem, update: TrackerUpdate): BatchItem {
  const next: BatchItem = { ...item };

  if (update.job) next.job = update.job;
  if (update.status) next.status = update.status;
  if (update.completedAt) next.completedAt = update.completedAt;
  if (update.error) next.error = update.error;
  if (update.statusFirstSeen) next.statusFirstSeen = update.statusFirstSeen;

  if (update.sseEvent) {
    next.sseEvents = [...next.sseEvents, update.sseEvent];
    next.sseEventCount = next.sseEvents.length;
  }
  if (update.pollEvent) {
    next.pollEvents = [...next.pollEvents, update.pollEvent];
    next.pollCount = next.pollEvents.length;
  }
  if (update.stageTimings) {
    next.stageTimings = { ...next.stageTimings, ...update.stageTimings };
  }

  return next;
}

function batchReducer(state: BatchState, action: BatchAction): BatchState {
  switch (action.type) {
    case "ADD_FILES": {
      const newItems = action.files.map(({ file, previewUrl, meta }) =>
        createItem(file, previewUrl, meta),
      );
      return { ...state, items: [...state.items, ...newItems] };
    }
    case "REMOVE_ITEM": {
      const item = state.items.find((i) => i.id === action.id);
      if (item) URL.revokeObjectURL(item.previewUrl);
      return {
        ...state,
        items: state.items.filter((i) => i.id !== action.id),
        selectedId: state.selectedId === action.id ? null : state.selectedId,
      };
    }
    case "CLEAR_ALL": {
      state.items.forEach((i) => URL.revokeObjectURL(i.previewUrl));
      return { ...state, items: [], selectedId: null };
    }
    case "SELECT_ITEM":
      return { ...state, selectedId: action.id };
    case "SET_UPDATE_MODE":
      return { ...state, updateMode: action.mode };
    case "SET_POLL_INTERVAL":
      return { ...state, pollIntervalMs: action.ms };
    case "SET_UPLOAD_GAP":
      return { ...state, uploadGapMs: action.ms };
    case "SET_RUNNING":
      return { ...state, isRunning: action.running };
    case "SET_RATE_LIMIT_WARNING":
      return { ...state, rateLimitWarning: action.warning };
    case "ITEM_UPLOAD_START":
      return {
        ...state,
        items: state.items.map((item) =>
          item.id === action.id
            ? {
                ...item,
                status: "uploading",
                uploadStartedAt: action.startedAt,
              }
            : item,
        ),
      };
    case "ITEM_UPLOAD_SUCCESS":
      return {
        ...state,
        items: state.items.map((item) =>
          item.id === action.id
            ? {
                ...item,
                jobId: action.jobId,
                uploadMs: action.uploadMs,
                requestId: action.requestId ?? undefined,
                status: "queued",
                stageTimings: {
                  ...item.stageTimings,
                  uploadMs: action.uploadMs,
                },
              }
            : item,
        ),
      };
    case "ITEM_UPLOAD_ERROR":
      return {
        ...state,
        items: state.items.map((item) =>
          item.id === action.id
            ? { ...item, status: "error", error: action.error }
            : item,
        ),
      };
    case "ITEM_TRACKER_UPDATE":
      return {
        ...state,
        items: state.items.map((item) =>
          item.id === action.id
            ? applyTrackerUpdate(item, action.update)
            : item,
        ),
      };
    default:
      return state;
  }
}

const initialState: BatchState = {
  items: [],
  selectedId: null,
  updateMode: "both",
  pollIntervalMs: 3000,
  uploadGapMs: 13000,
  isRunning: false,
  rateLimitWarning: null,
};

const BatchContext = createContext<{
  state: BatchState;
  dispatch: React.Dispatch<BatchAction>;
} | null>(null);

export function BatchProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(batchReducer, initialState);
  return (
    <BatchContext.Provider value={{ state, dispatch }}>
      {children}
    </BatchContext.Provider>
  );
}

export function useBatch() {
  const ctx = useContext(BatchContext);
  if (!ctx) throw new Error("useBatch must be used within BatchProvider");
  return ctx;
}

export function useSelectedItem(): BatchItem | null {
  const { state } = useBatch();
  return state.items.find((i) => i.id === state.selectedId) ?? null;
}
