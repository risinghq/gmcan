import type { ProjectStatusCode } from "@gmcan/contracts/public";

import { LIST } from "../paths";

export const PROJECT_STATUSES = ["active", "finished"] as const;

export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

/** A planned or active project is listed under "en ejecución". A completed or archived one is "concluidos". */
export function isOngoing(statusCode: ProjectStatusCode): boolean {
  return statusCode === "planned" || statusCode === "active";
}

export function projectStatus(raw?: string): ProjectStatus {
  return raw === "finished" ? "finished" : "active";
}

export function projectStatusOf(statusCode: ProjectStatusCode): ProjectStatus {
  return isOngoing(statusCode) ? "active" : "finished";
}

export function projectListUrl(status: ProjectStatus): string {
  return status === "finished" ? `${LIST.projects}?status=finished` : LIST.projects;
}
