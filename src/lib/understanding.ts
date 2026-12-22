// Understanding is rated per file; lectures and modules only show the summary of their files.

import type { StudyDocument, Understanding } from "./types.ts"

export const UNDERSTANDING: Record<Understanding, { label: string; short: string; dot: string; text: string; weight: number }> = {
  nicht_verstanden: { label: "Noch unklar", short: "Unklar", dot: "bg-destructive", text: "text-destructive", weight: 0 },
  teilweise: { label: "Teilweise verstanden", short: "Teilweise", dot: "bg-warning", text: "text-warning", weight: 0.5 },
  verstanden: { label: "Sitzt", short: "Sitzt", dot: "bg-success", text: "text-success", weight: 1 },
}
export const UNDERSTANDING_ORDER: Understanding[] = ["nicht_verstanden", "teilweise", "verstanden"]

/** Counts per level and a score 0–100 over the rated files (unklar 0, teilweise 50, sitzt 100); null if none rated. */
export function understandingSummary(files: Pick<StudyDocument, "understanding">[]) {
  const counts = { nicht_verstanden: 0, teilweise: 0, verstanden: 0, offen: 0 }
  for (const f of files) counts[f.understanding ?? "offen"]++
  const rated = files.length - counts.offen
  const score = rated ? Math.round((UNDERSTANDING_ORDER.reduce((s, k) => s + counts[k] * UNDERSTANDING[k].weight, 0) / rated) * 100) : null
  return { counts, rated, total: files.length, score }
}

/** Files that count for a module: everything assigned to one of its lectures, each file with the same weight. */
export function moduleLectureFiles<T extends Pick<StudyDocument, "module_id" | "lecture_id">>(docs: T[], moduleId: string): T[] {
  return docs.filter((d) => d.module_id === moduleId && d.lecture_id)
}
