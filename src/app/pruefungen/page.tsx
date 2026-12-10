"use client"

import { useState } from "react"
import { BookMarked, ChevronDown, Lightbulb, MapPin, Plus } from "lucide-react"
import { ExamPrep } from "@/components/exams/exam-prep"
import { Button } from "@/components/ui/button"
import { Badge, EmptyState, ModuleIcon, Page, PageHeader, Progress, Skeleton } from "@/components/common"
import { daysUntil, fmtDate, fmtTime } from "@/lib/dates"
import { updateRow, useTable } from "@/lib/db/store"
import { EXAM_TYPE } from "@/lib/meta"
import { EXAM_PREP_HOURS, studySuggestions } from "@/lib/priority"
import { openDialog } from "@/lib/ui"
import { cn } from "@/lib/utils"
import type { Exam, Module } from "@/lib/types"

function ExamCard({ exam, module, suggestion }: { exam: Exam; module?: Module; suggestion?: string }) {
  const days = daysUntil(exam.date)
  const past = days < 0
  const topics = exam.topics.split("\n").map((t) => t.trim()).filter(Boolean)
  const [prep, setPrep] = useState(false)
  return (
    <div className={cn("surface relative overflow-hidden p-5", past && "opacity-60")}>
      <div className="pointer-events-none absolute -top-20 -right-20 size-48 rounded-full blur-3xl" style={{ background: `${module?.color ?? "#7072ff"}26` }} />
      <div className="flex items-start gap-3">
        {module && <ModuleIcon module={module} size="lg" />}
        <div className="min-w-0 flex-1">
          <button className="block text-left font-medium hover:underline" onClick={() => openDialog({ kind: "exam", initial: exam })}>{exam.title}</button>
          <p className="text-xs text-muted-foreground">
            {fmtDate(exam.date, { weekday: "short", day: "2-digit", month: "long", year: "numeric" })} · {fmtTime(exam.date)} Uhr
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Badge className="bg-muted text-muted-foreground">{EXAM_TYPE[exam.exam_type]}</Badge>
            {exam.room && <span className="inline-flex items-center gap-1"><MapPin className="size-3" />{exam.room}</span>}
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className={cn("text-3xl font-semibold tabular-nums", !past && days <= 7 && "text-warning")}>{past ? "–" : days}</p>
          <p className="text-xs text-muted-foreground">{past ? "vorbei" : days === 1 ? "Tag" : "Tage"}</p>
        </div>
      </div>
      <div className="mt-5">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Vorbereitung</span>
          <span className="tabular-nums">{exam.progress}&nbsp;%</span>
        </div>
        <Progress value={exam.progress} color={module?.color} />
        {!past && (
          <div className="mt-2 flex gap-1">
            {[-10, 10].map((d) => (
              <button key={d} onClick={() => updateRow("exams", exam.id, { progress: Math.min(100, Math.max(0, exam.progress + d)) })}
                className="rounded-md border px-2 py-0.5 text-[11px] text-muted-foreground hover:text-foreground">{d > 0 ? `+${d}` : d}&nbsp;%</button>
            ))}
          </div>
        )}
      </div>
      {topics.length > 0 && (
        <div className="mt-4">
          <p className="mb-1.5 text-xs text-muted-foreground">Relevante Themen</p>
          <div className="flex flex-wrap gap-1.5">{topics.map((t) => <span key={t} className="rounded-md border bg-muted/30 px-2 py-0.5 text-xs">{t}</span>)}</div>
        </div>
      )}
      {suggestion && (
        <p className="mt-4 flex gap-2 rounded-lg bg-primary/8 p-3 text-[13px] text-foreground/90"><Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" />{suggestion}</p>
      )}
      {!past && (
        <div className="mt-4 border-t pt-3">
          <button onClick={() => setPrep(!prep)} aria-expanded={prep} className="flex w-full items-center justify-between text-xs font-medium text-muted-foreground hover:text-foreground">
            Prüfungsvorbereitung <ChevronDown className={cn("size-4 transition-transform", prep && "rotate-180")} />
          </button>
          {prep && <div className="mt-3"><ExamPrep exam={exam} /></div>}
        </div>
      )}
    </div>
  )
}

export default function ExamsPage() {
  const { rows: exams, loading } = useTable("exams")
  const { rows: modules } = useTable("modules")
  const sorted = [...exams].sort((a, b) => a.date.localeCompare(b.date))
  const upcoming = sorted.filter((e) => daysUntil(e.date) >= 0)
  const past = sorted.filter((e) => daysUntil(e.date) < 0).reverse()
  const suggestions = studySuggestions(exams, modules, new Date(), 60)

  return (
    <Page>
      <PageHeader title="Prüfungen" description={`Lernvorschläge gehen von ${EXAM_PREP_HOURS} h Vorbereitung je Prüfung aus und verteilen den offenen Rest auf die verbleibenden Tage.`}
        actions={<Button onClick={() => openDialog({ kind: "exam" })}><Plus /> Neue Prüfung</Button>} />
      {loading ? <Skeleton className="h-64" /> : exams.length === 0 ? (
        <EmptyState icon={BookMarked} title="Keine Prüfungen eingetragen" action={<Button size="sm" onClick={() => openDialog({ kind: "exam" })}><Plus /> Prüfung eintragen</Button>} />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {upcoming.map((e) => (
              <ExamCard key={e.id} exam={e} module={modules.find((m) => m.id === e.module_id)} suggestion={suggestions.find((s) => s.exam.id === e.id)?.text} />
            ))}
          </div>
          {past.length > 0 && (
            <>
              <h2 className="mt-8 mb-3 text-sm font-medium text-muted-foreground">Vergangene Prüfungen</h2>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {past.map((e) => <ExamCard key={e.id} exam={e} module={modules.find((m) => m.id === e.module_id)} />)}
              </div>
            </>
          )}
        </>
      )}
    </Page>
  )
}
