"use client"

import { useEffect, useState } from "react"
import { CheckCircle2, Layers, Pencil } from "lucide-react"
import { Button } from "@/components/ui/button"
import { EmptyState, ModuleTag, Progress } from "@/components/common"
import { Markdown } from "@/components/markdown"
import { insertRow, updateRow } from "@/lib/db/store"
import { CARD_KIND } from "@/lib/meta"
import { RATINGS, mcChoices, previewIntervals, renderCloze, review, studyQueue } from "@/lib/srs"
import { openDialog } from "@/lib/ui"
import { cn } from "@/lib/utils"
import type { Flashcard, Module } from "@/lib/types"

/** Question side as shown in reviews and quizzes. */
export function CardFront({ card }: { card: Flashcard }) {
  if (card.kind === "luecke") return <Markdown>{renderCloze(card.front)}</Markdown>
  return (
    <>
      <Markdown>{card.front}</Markdown>
      {card.kind === "mc" && (
        <ul className="mt-3 space-y-1">{mcChoices(card).map((c) => <li key={c} className="rounded-lg border px-3 py-1.5 text-sm">{c}</li>)}</ul>
      )}
      {card.kind === "wahr_falsch" && <p className="mt-2 text-sm text-muted-foreground">Wahr oder falsch?</p>}
    </>
  )
}

export function CardBack({ card }: { card: Flashcard }) {
  if (card.kind === "luecke") return <Markdown>{renderCloze(card.front, true)}</Markdown>
  if (card.kind === "wahr_falsch") return <p className="text-lg font-semibold">{card.back === "wahr" ? "Wahr" : "Falsch"}</p>
  return <Markdown>{card.back}</Markdown>
}

/** FSRS review session: due cards first, then new ones. Keys: Space = aufdecken, 1–4 = bewerten. */
export function ReviewSession({ cards, modules, newLimit = 20 }: { cards: Flashcard[]; modules: Module[]; newLimit?: number }) {
  // The queue is fixed when the session starts; cards rated "Nochmal" come back at the end.
  const [queue, setQueue] = useState(() => studyQueue(cards, newLimit).map((c) => c.id))
  const [pos, setPos] = useState(0)
  const [shown, setShown] = useState(false)
  const [done, setDone] = useState({ reviewed: 0, again: 0 })
  const card = cards.find((c) => c.id === queue[pos])
  const [intervals, setIntervals] = useState<Record<number, string>>({})

  const rate = async (grade: number) => {
    if (!card) return
    const now = new Date()
    const { patch, log } = review(card, grade as 1 | 2 | 3 | 4, now)
    setShown(false)
    setDone((d) => ({ reviewed: d.reviewed + 1, again: d.again + (grade === 1 ? 1 : 0) }))
    if (new Date(patch.due).getTime() - now.getTime() < 20 * 60_000) setQueue((q) => [...q, card.id])
    setPos((p) => p + 1)
    await updateRow("flashcards", card.id, patch)
    await insertRow("flashcard_reviews", log)
  }
  const reveal = () => {
    if (!card) return
    setIntervals(previewIntervals(card))
    setShown(true)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input, textarea, select")) return
      if (!shown && (e.key === " " || e.key === "Enter")) { e.preventDefault(); reveal() }
      else if (shown && ["1", "2", "3", "4"].includes(e.key)) void rate(Number(e.key))
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  if (!queue.length) return <EmptyState icon={CheckCircle2} title="Heute ist nichts fällig" text="Alle Wiederholungen erledigt. Neue Karten kannst du jederzeit anlegen." />
  if (!card) {
    return (
      <div className="surface mx-auto max-w-xl p-8 text-center">
        <CheckCircle2 className="mx-auto size-10 text-success" />
        <p className="mt-4 text-lg font-semibold">Session abgeschlossen</p>
        <p className="mt-1 text-sm text-muted-foreground">{done.reviewed} Bewertungen, davon {done.again}× „Nochmal“. Die nächsten Termine hat FSRS berechnet.</p>
      </div>
    )
  }
  const mod = modules.find((m) => m.id === card.module_id)
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <Progress value={(pos / queue.length) * 100} />
        <span className="shrink-0 tabular-nums">{pos + 1} / {queue.length}</span>
      </div>
      <div className="surface min-h-72 p-6">
        <div className="mb-4 flex items-center gap-2 text-xs text-muted-foreground">
          <Layers className="size-3.5" /> {CARD_KIND[card.kind ?? "basic"]}
          {card.state === 0 && <span className="rounded bg-primary/15 px-1.5 py-0.5 text-primary">neu</span>}
          <span className="ml-auto"><ModuleTag module={mod} /></span>
          <button aria-label="Karte bearbeiten" onClick={() => openDialog({ kind: "card", initial: card })} className="rounded p-1 hover:bg-muted hover:text-foreground"><Pencil className="size-3.5" /></button>
        </div>
        <CardFront card={card} />
        {shown && <div className="mt-6 border-t pt-6"><CardBack card={card} /></div>}
      </div>
      {!shown ? (
        <Button className="w-full" size="lg" onClick={reveal}>Antwort zeigen <span className="kbd ml-2">Leertaste</span></Button>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {RATINGS.map((r) => (
            <button key={r.grade} onClick={() => void rate(r.grade)}
              className={cn("surface surface-hover flex flex-col items-center gap-0.5 py-3 text-sm font-medium",
                r.grade === 1 && "text-destructive", r.grade === 3 && "text-primary", r.grade === 4 && "text-success")}>
              {r.label}
              <span className="text-[11px] font-normal text-muted-foreground">{intervals[r.grade]} · <span className="kbd">{r.key}</span></span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
