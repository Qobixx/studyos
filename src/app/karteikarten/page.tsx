"use client"

import { useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { AlertTriangle, BookOpenCheck, Brain, CalendarClock, FileUp, GraduationCap, Layers, Plus, Search, Sparkles, Trophy } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { EmptyState, ModuleSelect, ModuleTag, Page, PageHeader, Segmented, Skeleton } from "@/components/common"
import { Quiz } from "@/components/cards/quiz"
import { ReviewSession } from "@/components/cards/review"
import { insertRow, useTable } from "@/lib/db/store"
import { parseCards } from "@/lib/card-import"
import { CARD_KIND } from "@/lib/meta"
import { cardStats, isDifficult, isDue, isLearned, isNew, newCardFields, renderCloze } from "@/lib/srs"
import { openDialog } from "@/lib/ui"
import { cn } from "@/lib/utils"
import type { Flashcard } from "@/lib/types"

type Tab = "uebersicht" | "lernen" | "quiz"
type Filter = "alle" | "faellig" | "neu" | "schwierig" | "gelernt"

const FILTERS: Record<Filter, (c: Flashcard) => boolean> = {
  alle: () => true, faellig: (c) => isDue(c), neu: isNew, schwierig: isDifficult, gelernt: isLearned,
}

function dueLabel(c: Flashcard) {
  if (isNew(c)) return "neu"
  const ms = new Date(c.due).getTime() - Date.now()
  if (ms <= 0) return "fällig"
  const d = Math.ceil(ms / 86_400_000)
  return d <= 1 ? "morgen" : `in ${d} Tagen`
}

export default function FlashcardsPage() {
  const params = useSearchParams()
  const router = useRouter()
  const { rows: cards, loading } = useTable("flashcards")
  const { rows: modules } = useTable("modules")
  const tab = (params.get("tab") as Tab) ?? "uebersicht"
  const moduleId = params.get("module")
  const [filter, setFilter] = useState<Filter>("alle")
  const [query, setQuery] = useState("")
  const [session, setSession] = useState(0)

  const nav = (p: { tab?: Tab; module?: string | null }) => {
    const q = new URLSearchParams()
    const t = p.tab ?? tab
    const m = p.module === undefined ? moduleId : p.module
    if (t !== "uebersicht") q.set("tab", t)
    if (m) q.set("module", m)
    router.push(`/karteikarten${q.size ? `?${q}` : ""}`)
  }

  const importCards = async (file: File) => {
    const pairs = parseCards(await file.text())
    if (!pairs.length) return toast.error("Keine Karten erkannt", { description: "Erwartet: eine Karte pro Zeile, Vorder- und Rückseite durch Tab, ; oder , getrennt." })
    for (const [front, back] of pairs) {
      await insertRow("flashcards", { kind: "basic", front, back, options: [], module_id: moduleId, page_id: null, topic: "", tags: ["Import"], ...newCardFields() })
    }
    toast.success(`${pairs.length} Karten importiert`)
  }

  const scoped = useMemo(() => cards.filter((c) => !moduleId || c.module_id === moduleId), [cards, moduleId])
  const stats = cardStats(scoped)
  const shown = scoped
    .filter(FILTERS[filter])
    .filter((c) => !query || `${c.front} ${c.back} ${c.topic} ${c.tags.join(" ")}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => a.due.localeCompare(b.due))
  const decks = modules
    .map((m) => ({ m, s: cardStats(cards.filter((c) => c.module_id === m.id)) }))
    .filter((d) => d.s.total > 0)

  return (
    <Page className="max-w-6xl">
      <PageHeader
        title="Karteikarten"
        description="Spaced Repetition mit FSRS – Karten kommen wieder, kurz bevor du sie vergessen würdest"
        actions={
          <>
            <div className="w-44"><ModuleSelect value={moduleId} onChange={(m) => nav({ module: m })} modules={modules} emptyLabel="Alle Module" /></div>
            <Button variant="outline" asChild>
              <label className="cursor-pointer" title="CSV oder Anki-Textexport (Vorderseite, Rückseite)">
                <FileUp /> Importieren
                <input type="file" accept=".csv,.tsv,.txt,text/csv,text/plain" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void importCards(f) }} />
              </label>
            </Button>
            <Button onClick={() => openDialog({ kind: "card", initial: { module_id: moduleId } })}><Plus /> Neue Karte</Button>
          </>
        }
      />
      <div className="mb-5">
        <Segmented<Tab> value={tab} onChange={(t) => { setSession((s) => s + 1); nav({ tab: t }) }}
          options={[{ value: "uebersicht", label: "Übersicht", icon: Layers }, { value: "lernen", label: `Lernen (${stats.due + Math.min(stats.new, 20)})`, icon: Brain }, { value: "quiz", label: "Quiz", icon: Trophy }]} />
      </div>

      {loading ? <Skeleton className="h-64" /> : tab === "lernen" ? (
        <ReviewSession key={`${moduleId}-${session}`} cards={scoped} modules={modules} />
      ) : tab === "quiz" ? (
        <Quiz key={moduleId ?? "all"} cards={cards} modules={modules} initialModule={moduleId} />
      ) : !cards.length ? (
        <div className="surface p-8">
          <EmptyState icon={Layers} title="Noch keine Karteikarten" text="Lege Karten mit Fragen, Code, Formeln oder Lückentexten an. FSRS plant die Wiederholungen."
            action={<Button size="sm" onClick={() => openDialog({ kind: "card" })}><Plus /> Erste Karte</Button>} />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {([
              ["faellig", "Heute fällig", stats.due, CalendarClock],
              ["neu", "Neue Karten", stats.new, Sparkles],
              ["schwierig", "Schwierig", stats.difficult, AlertTriangle],
              ["gelernt", "Gelernt (≥ 3 Wochen)", stats.learned, BookOpenCheck],
            ] as const).map(([f, label, n, Icon]) => (
              <button key={f} onClick={() => setFilter(filter === f ? "alle" : f)} className={cn("surface surface-hover p-4 text-left", filter === f && "border-primary/50")}>
                <Icon className="size-4 text-muted-foreground" />
                <p className="mt-3 text-2xl font-semibold tabular-nums">{n}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </button>
            ))}
          </div>

          {!moduleId && decks.length > 0 && (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {decks.map(({ m, s }) => (
                <div key={m.id} className="surface flex items-center gap-3 p-4">
                  <span className="grid size-9 place-items-center rounded-lg" style={{ background: `${m.color}22`, color: m.color }}><GraduationCap className="size-4" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{m.name}</p>
                    <p className="text-xs text-muted-foreground">{s.total} Karten · {s.due} fällig · {s.new} neu</p>
                  </div>
                  <Button size="sm" variant={s.due + s.new ? "default" : "outline"} onClick={() => nav({ tab: "lernen", module: m.id })}>Lernen</Button>
                </div>
              ))}
            </div>
          )}

          <div className="surface">
            <div className="flex flex-wrap items-center gap-2 border-b p-3">
              <div className="relative min-w-48 flex-1">
                <Search className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground" />
                <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Karten durchsuchen…" className="pl-8" />
              </div>
              <span className="text-xs text-muted-foreground">{shown.length} Karten{filter !== "alle" && " (gefiltert)"}</span>
            </div>
            <ul className="divide-y">
              {shown.map((c) => (
                <li key={c.id}>
                  <button onClick={() => openDialog({ kind: "card", initial: c })} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted/30">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm">{(c.kind === "luecke" ? renderCloze(c.front) : c.front).replace(/[#*`]/g, "").slice(0, 160)}</p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">{CARD_KIND[c.kind ?? "basic"]}{c.topic && ` · ${c.topic}`}{c.tags.length > 0 && ` · ${c.tags.join(", ")}`}</p>
                    </div>
                    <ModuleTag module={modules.find((m) => m.id === c.module_id)} />
                    <span className={cn("w-20 shrink-0 text-right text-xs tabular-nums", isDue(c) ? "text-warning" : "text-muted-foreground")}>{dueLabel(c)}</span>
                  </button>
                </li>
              ))}
              {!shown.length && <li className="p-6 text-center text-sm text-muted-foreground">Keine Karten.</li>}
            </ul>
          </div>
        </div>
      )}
    </Page>
  )
}
