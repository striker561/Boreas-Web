import { HealthPanel } from "../components/Health/HealthPanel";
import { MultiDropZone } from "../components/Upload/MultiDropZone";
import { BatchControls } from "../components/Batch/BatchControls";
import { ComparisonGrid } from "../components/Results/ComparisonGrid";
import { LatencyTable } from "../components/Metrics/LatencyTable";
import { StageTimeline } from "../components/Metrics/StageTimeline";
import { SsePollCompare } from "../components/Debug/SsePollCompare";
import { RawJsonPanel } from "../components/Debug/RawJsonPanel";
import { useHealthQuery } from "../queries/health";
import { useActiveJobTrackers } from "../hooks/useJobTracker";
import {
  useRetentionAutoProbe,
  useRetentionPersistence,
} from "../hooks/useRetentionPersistence";
import { BatchProvider, useSelectedItem } from "../state/batchStore";

function WorkbenchInner() {
  const { health } = useHealthQuery();
  const selected = useSelectedItem();
  const ttlSeconds = health?.limits.result_url_ttl_seconds ?? 3600;

  useActiveJobTrackers();
  useRetentionPersistence(ttlSeconds);
  useRetentionAutoProbe(true);

  return (
    <main className="main">
      <div className="column">
        <h2 className="col-title">Pipeline</h2>
        <HealthPanel health={health} />
        <MultiDropZone />
        <BatchControls />
        <ComparisonGrid />
        <LatencyTable />
      </div>
      <div className="column column-sticky">
        <h2 className="col-title">Inspector</h2>
        <StageTimeline item={selected} />
        <SsePollCompare item={selected} />
        <RawJsonPanel item={selected} />
      </div>
    </main>
  );
}

export function WorkbenchPage() {
  return (
    <BatchProvider>
      <WorkbenchInner />
    </BatchProvider>
  );
}
