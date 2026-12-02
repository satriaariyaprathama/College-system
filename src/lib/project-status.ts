import type { Project, ProjectStatus } from "./types";

/**
 * College Hub has no separate `active` flag on projects. Its lifecycle contract is
 * `ProjectStatus` (src/lib/types.ts): `idea`, `planned`, `in_progress`, `completed`,
 * `archived`.
 *
 * Product decision (Wave 2 final acceptance): only projects that are actually being
 * worked on count as "Active Projects". `idea` and `planned` are still backlog, and
 * `completed` / `archived` are terminal. This mirrors the status picker's own labels
 * (idea = ide, planned = direncanakan, in_progress = dikerjakan).
 */
export const TERMINAL_PROJECT_STATUSES: ProjectStatus[] = ["completed", "archived"];
export const ACTIVE_PROJECT_STATUSES: ProjectStatus[] = ["in_progress"];

export function isActiveProjectStatus(status: ProjectStatus): boolean {
  return ACTIVE_PROJECT_STATUSES.includes(status);
}

export interface ProjectStatusCounts {
  total: number;
  active: number;
  idea: number;
  planned: number;
  in_progress: number;
  completed: number;
  archived: number;
}

export function countProjectStatuses(
  projects: Array<Pick<Project, "status">>,
): ProjectStatusCounts {
  const counts: ProjectStatusCounts = {
    total: projects.length,
    active: 0,
    idea: 0,
    planned: 0,
    in_progress: 0,
    completed: 0,
    archived: 0,
  };

  for (const project of projects) {
    switch (project.status) {
      case "idea":
        counts.idea += 1;
        break;
      case "planned":
        counts.planned += 1;
        break;
      case "in_progress":
        counts.in_progress += 1;
        break;
      case "completed":
        counts.completed += 1;
        break;
      case "archived":
        counts.archived += 1;
        break;
    }
    if (isActiveProjectStatus(project.status)) counts.active += 1;
  }

  return counts;
}