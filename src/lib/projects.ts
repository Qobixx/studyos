import type { Milestone, Project, Task } from "./types.ts"

/** Project progress in percent: finished milestones and tasks count equally; 100 once the project is finished. */
export function projectProgress(project: Project, milestones: Milestone[], tasks: Task[]): number {
  if (project.status === "abgeschlossen") return 100
  const ms = milestones.filter((m) => m.project_id === project.id)
  const ts = tasks.filter((t) => t.project_id === project.id && !t.archived)
  const total = ms.length + ts.length
  if (!total) return 0
  return Math.round(((ms.filter((m) => m.done).length + ts.filter((t) => t.status === "erledigt").length) / total) * 100)
}

/** "owner/repo" from a GitHub URL, or null. */
export function repoName(url: string | null): string | null {
  const m = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/.exec(url ?? "")
  return m ? m[1] : null
}
