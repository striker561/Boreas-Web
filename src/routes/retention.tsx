import { RetentionPanel } from "../components/Retention/RetentionPanel";
import { useHealthQuery } from "../queries/health";
import { useRetentionAutoProbe } from "../hooks/useRetentionPersistence";

export function RetentionPage() {
  const { health } = useHealthQuery();
  useRetentionAutoProbe(true);

  return (
    <main className="main single">
      <RetentionPanel
        ttlSeconds={health?.limits.result_url_ttl_seconds ?? 3600}
      />
    </main>
  );
}
