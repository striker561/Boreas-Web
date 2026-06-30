import { useQuery } from "@tanstack/react-query";
import { getBoreasHealth, getBoreasStatus } from "../api/health";
import { queryKeys } from "./keys";

export type ConnectionState =
  | "connected"
  | "degraded"
  | "disconnected"
  | "checking";

async function fetchHealthBundle() {
  await getBoreasStatus();
  return getBoreasHealth();
}

export function useHealthQuery() {
  const query = useQuery({
    queryKey: queryKeys.health,
    queryFn: fetchHealthBundle,
    refetchInterval: 30_000,
    retry: 1,
  });

  let connection: ConnectionState = "checking";
  if (query.isFetching && !query.data) connection = "checking";
  else if (query.isError) connection = "disconnected";
  else if (query.data?.status === "ok") connection = "connected";
  else if (query.data) connection = "degraded";

  return {
    connection,
    health: query.data ?? null,
    error: query.error instanceof Error ? query.error.message : null,
    lastChecked: query.dataUpdatedAt || null,
    refresh: () => void query.refetch(),
    isLoading: query.isLoading,
  };
}
