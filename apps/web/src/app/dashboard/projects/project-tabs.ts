import type { TabLink } from "@app/shared/components/tab-links.component";
import type { ProjectStatusCode } from "@gmcan/contracts/public";

import { LIST } from "../paths";
import { PROJECT_STATUSES, type ProjectStatus, projectStatusOf } from "./project-status";

const STATUS_LABELS: Record<ProjectStatus, string> = { active: "En ejecución", finished: "Concluidos" };

/** The projects lists and the funding sources page share one tab row, so each tab is a full path. */
export function projectTabs(
  current: ProjectStatus | "funding",
  projects: readonly { statusCode: ProjectStatusCode }[],
  fundingSources: number,
): TabLink[] {
  return [
    ...PROJECT_STATUSES.map((status) => ({
      label: `${STATUS_LABELS[status]} (${projects.filter((project) => projectStatusOf(project.statusCode) === status).length})`,
      path: LIST.projects,
      queryParams: { status: status === "active" ? null : status },
      current: status === current,
    })),
    {
      label: `Fuentes de financiamiento (${fundingSources})`,
      path: LIST.fundingSources,
      current: current === "funding",
    },
  ];
}
