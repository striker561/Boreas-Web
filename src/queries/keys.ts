export const queryKeys = {
  health: ["boreas", "health"] as const,
  status: ["boreas", "status"] as const,
  job: (jobId: string) => ["boreas", "job", jobId] as const,
  retention: ["retention", "records"] as const,
};
