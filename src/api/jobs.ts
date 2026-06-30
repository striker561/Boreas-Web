import { apiUrl, parseJsonResponse } from "./client";
import type { MediaJobQueuedResponse, MediaJobResponse } from "../types/boreas";

export interface CreateJobResult {
  data: MediaJobQueuedResponse;
  requestId: string | null;
  uploadMs: number;
}

export async function createBoreasJob(file: File): Promise<CreateJobResult> {
  const formData = new FormData();
  formData.append("file", file);

  const started = performance.now();
  const response = await fetch(apiUrl("/v1/media/jobs"), {
    method: "POST",
    body: formData,
  });
  const uploadMs = Math.round(performance.now() - started);

  const { data, requestId } =
    await parseJsonResponse<MediaJobQueuedResponse>(response);
  return { data, requestId, uploadMs };
}

export async function getBoreasJob(jobId: string): Promise<{
  data: MediaJobResponse;
  requestId: string | null;
}> {
  const response = await fetch(apiUrl(`/v1/media/jobs/${jobId}`));
  const { data, requestId } =
    await parseJsonResponse<MediaJobResponse>(response);
  return { data, requestId };
}
