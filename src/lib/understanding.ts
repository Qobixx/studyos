// Understanding of lectures (slides) and the module-wide summary.

import type { Lecture, LectureUnderstanding } from "./types.ts"

export const UNDERSTANDING: Record<LectureUnderstanding, { label: string; short: string; dot: string; text: string; weight: number }> = {
  nicht_verstanden: { label: "Noch unklar", short: "Unklar", dot: "bg-destructive", text: "text-destructive", weight: 0 },
  teilweise: { label: "Teilweise verstanden", short: "Teilweise", dot: "bg-warning", text: "text-warning", weight: 0.5 },
  verstanden: { label: "Sitzt", short: "Sitzt", dot: "bg-success", text: "text-success", weight: 1 },
}
export const UNDERSTANDING_ORDER: LectureUnderstanding[] = ["nicht_verstanden", "teilweise", "verstanden"]

/** Counts per level and a score 0–100 over the rated lectures (unklar 0, teilweise 50, sitzt 100); null if none rated. */
export function understandingSummary(lectures: Pick<Lecture, "understanding">[]) {
  const counts = { nicht_verstanden: 0, teilweise: 0, verstanden: 0, offen: 0 }
  for (const l of lectures) counts[l.understanding ?? "offen"]++
  const rated = lectures.length - counts.offen
  const score = rated ? Math.round((UNDERSTANDING_ORDER.reduce((s, k) => s + counts[k] * UNDERSTANDING[k].weight, 0) / rated) * 100) : null
  return { counts, rated, total: lectures.length, score }
}
