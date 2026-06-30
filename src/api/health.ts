import { apiUrl, parseJsonResponse } from "./client";
import type { HealthReport, HealthStatusPayload } from "../types/boreas";

export async function getBoreasStatus(): Promise<HealthStatusPayload> {
  const response = await fetch(apiUrl("/"));
  const { data } = await parseJsonResponse<HealthStatusPayload>(response);
  return data;
}

export async function getBoreasHealth(): Promise<HealthReport> {
  const response = await fetch(apiUrl("/health"));
  const { data } = await parseJsonResponse<HealthReport>(response);
  return data;
}
