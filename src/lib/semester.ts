import type { Module } from "./types.ts"

/** ECTS-weighted grade average (German scale), only over modules that have a grade and ECTS. */
export function gradeAverage(modules: Pick<Module, "ects" | "grade">[]): number | null {
  const graded = modules.filter((m) => m.grade != null && m.ects > 0)
  const ects = graded.reduce((a, m) => a + m.ects, 0)
  if (!ects) return null
  return Math.floor((graded.reduce((a, m) => a + m.grade! * m.ects, 0) / ects) * 10) / 10
}

export function ectsSummary(modules: Pick<Module, "ects" | "status">[]) {
  return {
    total: modules.reduce((a, m) => a + m.ects, 0),
    done: modules.filter((m) => m.status === "abgeschlossen").reduce((a, m) => a + m.ects, 0),
  }
}

export const fmtGrade = (g: number | null) => (g == null ? "–" : g.toFixed(1).replace(".", ","))
