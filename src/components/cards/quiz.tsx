"use client"

import { useState } from "react"
import { Check, RotateCcw, Trophy, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { EmptyState, Field, ModuleSelect, NativeSelect, Progress } from "@/components/common"
import { Markdown } from "@/components/markdown"
import { CardBack } from "./review"
import { CARD_KIND } from "@/lib/meta"
import { clozeAnswers, mcChoices, renderCloze, sameAnswer } from "@/lib/srs"
import { cn } from "@/lib/utils"
import type { CardKind, Flashcard, Module } from "@/lib/types"

type Result = { card: Flashcard; correct: boolean; given: string }

/** One question; reports right/wrong. Free-text answers are self-assessed after seeing the solution. */
function Question({ card, onAnswer }: { card: Flashcard; onAnswer: (correct: boolean, given: string) => void }) {
  const [given, setGiven] = useState("")
  const [gaps, setGaps] = useState<string[]>(() => clozeAnswers(card.front).map(() => ""))
  const [checked, setChecked] = useState<boolean | null>(null)
  const [revealed, setRevealed] = useState(false)

  const choose = (answer: string, correct: boolean) => {
    setGiven(answer)
    setChecked(correct)
  }
  const next = (
    <Button className="mt-4" onClick={() => onAnswer(!!checked, given)}>Weiter</Button>
  )

  if (card.kind === "mc" || card.kind === "wahr_falsch") {
    const choices = card.kind === "mc" ? mcChoices(card) : ["wahr", "falsch"]
    return (
      <div>
        <Markdown>{card.front}</Markdown>
        <div className={cn("mt-4 grid gap-2", card.kind === "wahr_falsch" && "grid-cols-2")}>
          {choices.map((c) => {
            const right = c === card.back
            return (
              <button key={c} disabled={checked !== null} onClick={() => choose(c, right)}
                className={cn("rounded-lg border px-4 py-2.5 text-left text-sm transition-colors enabled:hover:bg-muted/50",
                  checked !== null && right && "border-success/60 bg-success/10",
                  checked === false && c === given && "border-destructive/60 bg-destructive/10")}>
                {card.kind === "wahr_falsch" ? (c === "wahr" ? "Wahr" : "Falsch") : c}
              </button>
            )
          })}
        </div>
        {checked !== null && next}
      </div>
    )
  }

  if (card.kind === "luecke") {
    const answers = clozeAnswers(card.front)
    return (
      <div>
        <Markdown>{renderCloze(card.front)}</Markdown>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {answers.map((a, i) => (
            <Input key={i} aria-label={`Lücke ${i + 1}`} placeholder={`Lücke ${i + 1}`} value={gaps[i]} disabled={checked !== null}
              onChange={(e) => setGaps((g) => g.map((x, j) => (j === i ? e.target.value : x)))}
              className={cn(checked !== null && (sameAnswer(gaps[i], a) ? "border-success/60" : "border-destructive/60"))} />
          ))}
        </div>
        {checked === null ? (
          <Button className="mt-4" onClick={() => choose(gaps.join(", "), answers.every((a, i) => sameAnswer(gaps[i], a)))}>Prüfen</Button>
        ) : (
          <>
            <div className="mt-4 rounded-lg bg-muted/40 p-3 text-sm"><Markdown>{renderCloze(card.front, true)}</Markdown></div>
            {next}
          </>
        )}
      </div>
    )
  }

  // basic / code: free text, then compare with the solution and assess yourself
  return (
    <div>
      <Markdown>{card.front}</Markdown>
      <Textarea className={cn("mt-4", card.kind === "code" && "font-mono text-[13px]")} rows={card.kind === "code" ? 6 : 3} placeholder="Deine Antwort…"
        value={given} onChange={(e) => setGiven(e.target.value)} disabled={revealed} />
      {!revealed ? (
        <Button className="mt-4" onClick={() => { setRevealed(true); if (given.trim() && sameAnswer(given, card.back)) setChecked(true) }}>Lösung zeigen</Button>
      ) : (
        <div className="mt-4 space-y-3">
          <div className="rounded-lg bg-muted/40 p-4"><CardBack card={card} /></div>
          <p className="text-xs text-muted-foreground">Vergleiche deine Antwort mit der Lösung:</p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onAnswer(true, given)}><Check /> Richtig</Button>
            <Button variant="outline" onClick={() => onAnswer(false, given)}><X /> Falsch</Button>
          </div>
        </div>
      )}
    </div>
  )
}

/** Quiz over a random selection of cards. Does not change the spaced-repetition schedule. */
export function Quiz({ cards, modules, initialModule }: { cards: Flashcard[]; modules: Module[]; initialModule: string | null }) {
  const [moduleId, setModuleId] = useState<string | null>(initialModule)
  const [kind, setKind] = useState<CardKind | "">("")
  const [count, setCount] = useState(10)
  const [questions, setQuestions] = useState<Flashcard[] | null>(null)
  const [results, setResults] = useState<Result[]>([])

  const pool = cards.filter((c) => (!moduleId || c.module_id === moduleId) && (!kind || c.kind === kind))
  const begin = () => {
    const shuffled = [...pool]
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
    }
    setQuestions(shuffled.slice(0, count))
    setResults([])
  }

  if (!questions) {
    return (
      <div className="surface mx-auto max-w-xl space-y-4 p-6">
        <p className="font-medium">Quiz zusammenstellen</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Modul"><ModuleSelect value={moduleId} onChange={setModuleId} modules={modules} emptyLabel="Alle Module" /></Field>
          <Field label="Fragetyp">
            <NativeSelect value={kind} onChange={(e) => setKind(e.target.value as CardKind | "")}>
              <option value="">Alle Typen</option>
              {Object.entries(CARD_KIND).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </NativeSelect>
          </Field>
          <Field label="Fragen">
            <NativeSelect value={count} onChange={(e) => setCount(Number(e.target.value))}>{[5, 10, 20, 50].map((n) => <option key={n} value={n}>{n}</option>)}</NativeSelect>
          </Field>
        </div>
        <p className="text-xs text-muted-foreground">{pool.length} passende Karten. Das Quiz verändert deine Wiederholungstermine nicht.</p>
        <Button disabled={!pool.length} onClick={begin}>Quiz starten</Button>
      </div>
    )
  }

  const current = questions[results.length]
  if (!current) {
    const right = results.filter((r) => r.correct).length
    return (
      <div className="surface mx-auto max-w-2xl space-y-4 p-6">
        <div className="text-center">
          <Trophy className="mx-auto size-10 text-warning" />
          <p className="mt-3 text-2xl font-semibold tabular-nums">{right} / {results.length} richtig</p>
          <p className="text-sm text-muted-foreground">{Math.round((right / results.length) * 100)}&nbsp;%</p>
        </div>
        {results.some((r) => !r.correct) && (
          <div>
            <p className="mb-2 text-sm font-medium">Zum Wiederholen</p>
            <ul className="space-y-2">
              {results.filter((r) => !r.correct).map((r) => (
                <li key={r.card.id} className="rounded-lg border p-3 text-sm">
                  <div className="line-clamp-2 text-muted-foreground">{r.card.kind === "luecke" ? renderCloze(r.card.front) : r.card.front}</div>
                  <div className="mt-1"><CardBack card={r.card} /></div>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex justify-center gap-2">
          <Button onClick={begin}><RotateCcw /> Neues Quiz</Button>
          <Button variant="ghost" onClick={() => setQuestions(null)}>Einstellungen</Button>
        </div>
      </div>
    )
  }

  if (!questions.length) return <EmptyState icon={Trophy} title="Keine Karten für dieses Quiz" />
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <Progress value={(results.length / questions.length) * 100} />
        <span className="shrink-0 tabular-nums">Frage {results.length + 1} / {questions.length}</span>
      </div>
      <div className="surface p-6">
        <p className="mb-4 text-xs text-muted-foreground">{CARD_KIND[current.kind ?? "basic"]}</p>
        <Question key={current.id} card={current} onAnswer={(correct, given) => setResults((r) => [...r, { card: current, correct, given }])} />
      </div>
    </div>
  )
}
