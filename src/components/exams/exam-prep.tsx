"use client"

import Link from "next/link"
import { useState } from "react"
import { CalendarPlus, ListPlus, RotateCcw } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/common"
import { StatusDot } from "@/components/knowledge/page-tree"
import { fmtDate, fmtMinutes } from "@/lib/dates"
import { cachedRows, insertRow, updateRow, useTable } from "@/lib/db/store"
import { createPage } from "@/lib/knowledge-db"
import { findByTitle } from "@/lib/knowledge"
import { KNOWLEDGE_STATUS } from "@/lib/meta"
import { examPlan } from "@/lib/priority"
import type { Exam, KnowledgeStatus } from "@/lib/types"

const PER_DAY_KEY = "studyos:exam-minutes"

/** Topic statuses and an automatic study plan up to the exam. Topics are the module's knowledge pages. */
export function ExamPrep({ exam }: { exam: Exam }) {
  const { rows: pages } = useTable("knowledge_pages")
  const [perDay, setPerDay] = useState(() => Number(localStorage.getItem(PER_DAY_KEY)) || 90)
  const topics = pages.filter((p) => exam.module_id && p.module_id === exam.module_id && p.kind !== "thema").sort((a, b) => a.position - b.position)
  const listed = exam.topics.split("\n").map((t) => t.trim()).filter(Boolean)
  const missingTopics = listed.filter((t) => !findByTitle(topics, t))
  const plan = examPlan(exam, pages, perDay)

  const importTopics = async () => {
    for (const title of missingTopics) await createPage({ title, module_id: exam.module_id, kind: "seite", status: "nicht_gelernt" })
    toast.success(`${missingTopics.length} Themen als Wissensseiten angelegt`)
  }
  /** Copies the plan into the Daily Planner as learning blocks, one per topic and day. */
  const toPlanner = async () => {
    let n = 0
    for (const day of plan.days) {
      let start = 16 * 60
      for (const it of day.items) {
        const exists = cachedRows("plan_items").some((p) => p.date === day.date && p.page_id === it.page.id)
        if (!exists) {
          await insertRow("plan_items", { date: day.date, start_minute: start, duration_minutes: it.minutes, kind: "lernen", title: `${it.page.title} lernen`, module_id: exam.module_id, page_id: it.page.id, task_id: null, done: false })
          n++
        }
        start += it.minutes
      }
    }
    toast.success(n ? `${n} Lernblöcke in den Daily Planner übernommen` : "Alle Blöcke stehen schon im Planer")
  }

  if (!exam.module_id) return <p className="text-xs text-muted-foreground">Ordne die Prüfung einem Modul zu, um Themen und Lernplan zu sehen.</p>

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">Themenstatus</p>
          {missingTopics.length > 0 && (
            <Button size="xs" variant="ghost" onClick={() => void importTopics()}><ListPlus /> {missingTopics.length} Themen aus der Liste anlegen</Button>
          )}
        </div>
        {topics.length ? (
          <ul className="space-y-1">
            {topics.map((p) => (
              <li key={p.id} className="flex items-center gap-2 text-[13px]">
                <StatusDot status={p.status} />
                <Link href={`/wissen?page=${p.id}`} className="min-w-0 flex-1 truncate hover:underline">{p.title}</Link>
                <NativeSelect aria-label={`Status ${p.title}`} value={p.status} onChange={(e) => updateRow("knowledge_pages", p.id, { status: e.target.value as KnowledgeStatus })} className="h-7 w-36 text-xs">
                  {Object.entries(KNOWLEDGE_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </NativeSelect>
              </li>
            ))}
          </ul>
        ) : <p className="text-xs text-muted-foreground">Noch keine Themen. Lege Wissensseiten für dieses Modul an oder übernimm die Themenliste.</p>}
      </div>

      <div>
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">Lernplan bis zur Prüfung</p>
          <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Input type="number" min={15} max={600} step={15} value={perDay} className="h-7 w-20 text-xs"
              onChange={(e) => { const v = Math.max(15, Math.min(600, Number(e.target.value) || 15)); setPerDay(v); localStorage.setItem(PER_DAY_KEY, String(v)) }} />
            min/Tag
          </label>
        </div>
        {plan.needed === 0 ? (
          <p className="text-xs text-success">Alle Themen sind prüfungssicher. Nur noch wiederholen.</p>
        ) : (
          <>
            <p className="mb-2 text-xs text-muted-foreground">
              Noch etwa {fmtMinutes(plan.needed)} Lernzeit nötig.{" "}
              {plan.missing > 0 ? <span className="text-destructive">Es fehlen {fmtMinutes(plan.missing)} – erhöhe die Minuten pro Tag.</span> : "Passt in die verbleibende Zeit."}
            </p>
            <ol className="max-h-56 space-y-1.5 overflow-y-auto pr-1 text-[13px]">
              {plan.days.map((d) => (
                <li key={d.date} className="flex gap-2">
                  <span className="w-20 shrink-0 text-xs text-muted-foreground tabular-nums">{fmtDate(d.date, { weekday: "short", day: "2-digit", month: "2-digit" })}</span>
                  <span className="min-w-0 flex-1">{d.items.map((i) => `${i.page.title} (${i.minutes} min)`).join(", ")}</span>
                </li>
              ))}
              {plan.repetitionDay && (
                <li className="flex gap-2 text-primary">
                  <span className="w-20 shrink-0 text-xs tabular-nums">{fmtDate(plan.repetitionDay, { weekday: "short", day: "2-digit", month: "2-digit" })}</span>
                  <span className="flex items-center gap-1"><RotateCcw className="size-3" /> Wiederholung aller Themen</span>
                </li>
              )}
            </ol>
            {plan.days.length > 0 && <Button size="xs" variant="outline" className="mt-2" onClick={() => void toPlanner()}><CalendarPlus /> In den Daily Planner übernehmen</Button>}
          </>
        )}
      </div>
    </div>
  )
}
