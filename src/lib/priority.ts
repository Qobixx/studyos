// Transparent, rule-based prioritisation (no AI). Every point added comes with a reason shown in the UI.
import type { Exam, KnowledgePage, KnowledgeStatus, Module, Priority, Task } from "./types.ts"
import { addDays, daysUntil, isoDate } from "./dates.ts"

export const PRIORITY_POINTS: Record<Priority, number> = { niedrig: 5, mittel: 15, hoch: 30, dringend: 45 }

/** Assumed total preparation time for one exam; drives the daily study suggestion. */
export const EXAM_PREP_HOURS = 20

export interface Scored<T> {
  item: T
  score: number
  reasons: string[]
}

function nextExamDays(moduleId: string | null, exams: Exam[], now: Date): number | null {
  if (!moduleId) return null
  const days = exams
    .filter((e) => e.module_id === moduleId)
    .map((e) => daysUntil(e.date, now))
    .filter((d) => d >= 0)
  return days.length ? Math.min(...days) : null
}

export function scoreTask(task: Task, modules: Module[], exams: Exam[], now = new Date()): Scored<Task> {
  const reasons: string[] = []
  let score = PRIORITY_POINTS[task.priority]
  if (task.priority === "hoch" || task.priority === "dringend") reasons.push(`Priorität ${task.priority}`)

  if (task.due_date) {
    const d = daysUntil(task.due_date, now)
    const pts = d < 0 ? 50 : d === 0 ? 40 : d === 1 ? 32 : d <= 3 ? 24 : d <= 7 ? 12 : 0
    score += pts
    if (d < 0) reasons.push(`seit ${-d} ${-d === 1 ? "Tag" : "Tagen"} überfällig`)
    else if (pts) reasons.push(d === 0 ? "heute fällig" : d === 1 ? "morgen fällig" : `fällig in ${d} Tagen`)
    if (pts && d <= 3 && (task.estimated_minutes ?? 0) >= 120) {
      score += 6
      reasons.push("großer Aufwand, früh beginnen")
    }
  }

  const mod = modules.find((m) => m.id === task.module_id)
  if (mod) {
    score += (mod.importance - 1) * 6
    const examIn = nextExamDays(mod.id, exams, now)
    if (examIn !== null && examIn <= 14) {
      score += Math.round((14 - examIn) * 1.5)
      reasons.push(`Klausur ${mod.name} in ${examIn} Tagen`)
      if (mod.progress < 40) {
        score += 8
        reasons.push(`Lernstand nur ${mod.progress} %`)
      }
    }
  }
  return { item: task, score, reasons }
}

export function rankTasks(tasks: Task[], modules: Module[], exams: Exam[], now = new Date()): Scored<Task>[] {
  return tasks
    .filter((t) => t.status !== "erledigt" && !t.archived)
    .map((t) => scoreTask(t, modules, exams, now))
    .sort((a, b) => b.score - a.score)
}

export interface StudySuggestion {
  exam: Exam
  module: Module | undefined
  days: number
  minutes: number
  text: string
}

/** Daily study time per upcoming exam: remaining preparation spread over the remaining days. */
export function studySuggestions(exams: Exam[], modules: Module[], now = new Date(), horizonDays = 21): StudySuggestion[] {
  return exams
    .map((exam) => ({ exam, days: daysUntil(exam.date, now) }))
    .filter(({ days }) => days >= 0 && days <= horizonDays)
    .sort((a, b) => a.days - b.days)
    .map(({ exam, days }) => {
      const mod = modules.find((m) => m.id === exam.module_id)
      const remaining = ((100 - exam.progress) / 100) * EXAM_PREP_HOURS * 60
      const raw = remaining / Math.max(days, 1)
      const minutes = Math.min(180, Math.max(15, Math.round(raw / 15) * 15))
      const when = days === 0 ? "heute" : days === 1 ? "morgen" : `in ${days} Tagen`
      const text = `${exam.title} ist ${when}. Dein Vorbereitungsstand liegt bei ${exam.progress} %. Plane heute ${minutes} Minuten dafür ein.`
      return { exam, module: mod, days, minutes, text }
    })
}

/** Minutes a topic still needs, by self-assessed understanding. */
export const TOPIC_MINUTES: Record<KnowledgeStatus, number> = {
  nicht_gelernt: 60, grundkenntnisse: 45, in_bearbeitung: 30, gut_verstanden: 15, pruefungssicher: 0,
}
const STATUS_TEXT: Record<KnowledgeStatus, string> = {
  nicht_gelernt: "noch nicht gelernt", grundkenntnisse: "noch niedrig", in_bearbeitung: "noch nicht sicher", gut_verstanden: "gut", pruefungssicher: "prüfungssicher",
}
const WEAKNESS: Record<KnowledgeStatus, number> = { nicht_gelernt: 4, grundkenntnisse: 3, in_bearbeitung: 2, gut_verstanden: 1, pruefungssicher: 0 }

/** Topics of a module that still need work (overview pages are skipped). */
export function openTopics(pages: KnowledgePage[], moduleId: string | null) {
  return pages.filter((p) => p.module_id === moduleId && p.kind !== "thema" && TOPIC_MINUTES[p.status] > 0)
}

export interface TopicSuggestion {
  page: KnowledgePage
  exam: Exam
  days: number
  minutes: number
  score: number
  text: string
}

/** Weak knowledge topics of modules with an exam in the next `horizonDays`, most urgent first. */
export function topicSuggestions(pages: KnowledgePage[], exams: Exam[], now = new Date(), horizonDays = 21): TopicSuggestion[] {
  const out: TopicSuggestion[] = []
  for (const exam of exams) {
    const days = daysUntil(exam.date, now)
    if (days < 0 || days > horizonDays) continue
    for (const page of openTopics(pages, exam.module_id)) {
      if (WEAKNESS[page.status] < 2) continue
      const minutes = TOPIC_MINUTES[page.status]
      const when = days === 0 ? "heute" : days === 1 ? "morgen" : `in ${days} Tagen`
      out.push({
        page, exam, days, minutes,
        score: WEAKNESS[page.status] * 10 + (horizonDays - days) * 2,
        text: `${exam.title} ist ${when}. Dein Verständnis für ${page.title} ist ${STATUS_TEXT[page.status]}. Plane heute ${minutes} Minuten dafür ein.`,
      })
    }
  }
  return out.sort((a, b) => b.score - a.score)
}

export interface PlanDay {
  date: string
  items: { page: KnowledgePage; minutes: number }[]
  minutes: number
}

/**
 * Exam study plan: open topics (weakest first) spread over the days until the exam, at most
 * `minutesPerDay` per day; the last day before the exam stays free for repetition.
 * `missing` > 0 means the available time is not enough.
 */
export function examPlan(exam: Exam, pages: KnowledgePage[], minutesPerDay: number, now = new Date()) {
  const daysLeft = daysUntil(exam.date, now)
  const studyDays = Math.max(0, daysLeft - 1)
  const queue = openTopics(pages, exam.module_id)
    .sort((a, b) => WEAKNESS[b.status] - WEAKNESS[a.status] || a.position - b.position)
    .map((page) => ({ page, left: TOPIC_MINUTES[page.status] }))
  const days: PlanDay[] = []
  for (let i = 0; i < studyDays && queue.length; i++) {
    const day: PlanDay = { date: isoDate(addDays(now, i)), items: [], minutes: 0 }
    while (queue.length && day.minutes < minutesPerDay) {
      const q = queue[0]
      const take = Math.min(q.left, minutesPerDay - day.minutes)
      day.items.push({ page: q.page, minutes: take })
      day.minutes += take
      q.left -= take
      if (q.left <= 0) queue.shift()
    }
    days.push(day)
  }
  const needed = openTopics(pages, exam.module_id).reduce((a, p) => a + TOPIC_MINUTES[p.status], 0)
  return { days, needed, missing: queue.reduce((a, q) => a + q.left, 0), repetitionDay: daysLeft >= 1 ? isoDate(addDays(now, daysLeft - 1)) : null }
}
