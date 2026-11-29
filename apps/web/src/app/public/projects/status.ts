export const PROJECT_STATUSES = ["active", "finished"] as const;

export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export function projectStatus(raw?: string): ProjectStatus {
  return raw === "finished" ? "finished" : "active";
}
