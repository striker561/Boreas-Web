import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  clearRetentionRecords,
  deleteRetentionRecord,
  getAllRetentionRecords,
} from "../lib/db";
import { runRetentionSweep } from "../lib/retention";
import { queryKeys } from "./keys";

export function useRetentionRecords() {
  return useQuery({
    queryKey: queryKeys.retention,
    queryFn: getAllRetentionRecords,
    refetchInterval: 60_000,
  });
}

export function useRetentionSweep() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: runRetentionSweep,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.retention });
    },
  });
}

export function useDeleteRetentionRecord() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteRetentionRecord,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.retention });
    },
  });
}

export function useClearRetentionRecords() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: clearRetentionRecords,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.retention });
    },
  });
}
