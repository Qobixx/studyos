// Spaced repetition with FSRS (ts-fsrs) plus helpers for quiz question types. Tested in srs.test.ts.
import { createEmptyCard, fsrs, Rating, type Card, type Grade } from "ts-fsrs"
import type { Flashcard } from "./types.ts"

const scheduler = fsrs({ enable_fuzz: true })

export const RATINGS: { grade: Grade; label: string; key: string }[] = [
  { grade: Rating.Again, label: "Nochmal", key: "1" },
  { grade: Rating.Hard, label: "Schwer", key: "2" },
  { grade: Rating.Good, label: "Gut", key: "3" },
  { grade: Rating.Easy, label: "Leicht", key: "4" },
]

type SrsFields = Pick<Flashcard, "due" | "stability" | "difficulty" | "scheduled_days" | "learning_steps" | "reps" | "lapses" | "state" | "last_review">

/** FSRS fields for a brand-new card. */
export function newCardFields(now = new Date()): SrsFields {
  return fromCard(createEmptyCard(now))
}

function toCard(c: Flashcard): Card {
  return {
    due: new Date(c.due), stability: c.stability ?? 0, difficulty: c.difficulty ?? 0, scheduled_days: c.scheduled_days ?? 0,
    learning_steps: c.learning_steps ?? 0, reps: c.reps ?? 0, lapses: c.lapses ?? 0, state: (c.state ?? 0) as Card["state"],
    last_review: c.last_review ? new Date(c.last_review) : undefined,
  }
}

function fromCard(card: Card): SrsFields {
  return {
    due: card.due.toISOString(), stability: card.stability, difficulty: card.difficulty, scheduled_days: card.scheduled_days,
    learning_steps: card.learning_steps, reps: card.reps, lapses: card.lapses, state: card.state,
    last_review: card.last_review ? card.last_review.toISOString() : null,
  }
}

/** Applies a rating: new FSRS state for the card plus the review log row. */
export function review(c: Flashcard, grade: Grade, now = new Date()) {
  const elapsed = c.last_review ? (now.getTime() - new Date(c.last_review).getTime()) / 86_400_000 : 0
  const { card } = scheduler.next(toCard(c), now, grade)
  return {
    patch: fromCard(card),
    log: { flashcard_id: c.id, rating: grade, reviewed_at: now.toISOString(), elapsed_days: Math.max(0, elapsed), scheduled_days: card.scheduled_days },
  }
}

/** Human-readable next interval per rating ("10 min", "3 Tage"). */
export function previewIntervals(c: Flashcard, now = new Date()): Record<number, string> {
  const preview = scheduler.repeat(toCard(c), now)
  return Object.fromEntries(RATINGS.map(({ grade }) => [grade, fmtInterval(preview[grade].card.due.getTime() - now.getTime())]))
}

export function fmtInterval(ms: number): string {
  const min = Math.max(1, Math.round(ms / 60_000))
  if (min < 60) return `${min} min`
  const h = Math.round(min / 60)
  if (h < 24) return `${h} h`
  const d = Math.round(h / 24)
  if (d < 31) return `${d} ${d === 1 ? "Tag" : "Tage"}`
  const m = Math.round(d / 30)
  return m < 12 ? `${m} ${m === 1 ? "Monat" : "Monate"}` : `${(d / 365).toFixed(1).replace(".", ",")} Jahre`
}

export const isNew = (c: Flashcard) => (c.state ?? 0) === 0
export const isDue = (c: Flashcard, now = new Date()) => !isNew(c) && new Date(c.due) <= now
/** "Schwierig": often forgotten or high FSRS difficulty. */
export const isDifficult = (c: Flashcard) => (c.lapses ?? 0) >= 2 || (!isNew(c) && (c.difficulty ?? 0) >= 7)
/** "Gelernt": in long-term review with an interval of at least 3 weeks. */
export const isLearned = (c: Flashcard) => c.state === 2 && (c.scheduled_days ?? 0) >= 21

export function cardStats(cards: Flashcard[], now = new Date()) {
  return {
    total: cards.length,
    due: cards.filter((c) => isDue(c, now)).length,
    new: cards.filter(isNew).length,
    difficult: cards.filter(isDifficult).length,
    learned: cards.filter(isLearned).length,
  }
}

/** Study queue: due cards (most overdue first), then up to `newLimit` new cards. */
export function studyQueue(cards: Flashcard[], newLimit = 20, now = new Date()): Flashcard[] {
  const due = cards.filter((c) => isDue(c, now)).sort((a, b) => a.due.localeCompare(b.due))
  return [...due, ...cards.filter(isNew).sort((a, b) => a.created_at.localeCompare(b.created_at)).slice(0, newLimit)]
}

// ── Quiz helpers ────────────────────────────────────────────────────────────

const CLOZE = /\{\{(.+?)\}\}/g

/** Answers of a cloze text "SQL steht für {{Structured}} Query Language". */
export const clozeAnswers = (text: string) => [...text.matchAll(CLOZE)].map((m) => m[1].trim())
/** Cloze text with gaps replaced by "____" (or by the answers in bold). */
export const renderCloze = (text: string, reveal = false) => text.replace(CLOZE, (_, a: string) => (reveal ? `**${a.trim()}**` : "_____"))

const normalize = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ").replace(/[.;,!]+$/, "")
/** Lenient comparison for typed answers (case, whitespace, trailing punctuation). */
export const sameAnswer = (a: string, b: string) => normalize(a) === normalize(b)

/** Correct answer + alternatives in a stable shuffled order (seeded by card id). */
export function mcChoices(c: Pick<Flashcard, "id" | "back" | "options">): string[] {
  const all = [...new Set([c.back.trim(), ...c.options.map((o) => o.trim())].filter(Boolean))]
  let seed = [...c.id].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7)
  const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32)
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[all[i], all[j]] = [all[j], all[i]]
  }
  return all
}
