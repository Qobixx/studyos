"use client"

import Link from "next/link"
import { UnderstandingBar } from "@/components/understanding"
import { moduleLectureFiles } from "@/lib/understanding"
import { useState } from "react"
import { ArrowUpRight, GraduationCap, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge, EmptyState, ModuleIcon, Page, PageHeader, Progress, Segmented, Skeleton } from "@/components/common"
import { daysUntil, fmtDate } from "@/lib/dates"
import { useTable } from "@/lib/db/store"
import { MODULE_STATUS } from "@/lib/meta"
import { openDialog } from "@/lib/ui"
import type { ModuleStatus } from "@/lib/types"

type Filter = "aktiv" | "alle" | "abgeschlossen" | "archiviert"

export default function ModulesPage() {
  const { rows: modules, loading } = useTable("modules")
  const { rows: tasks } = useTable("tasks")
  const { rows: semesters } = useTable("semesters")
  const { rows: docs } = useTable("documents")
  const [filter, setFilter] = useState<Filter>("aktiv")
  const shown = modules.filter((m) => (filter === "alle" ? m.status !== "archiviert" : m.status === filter))
  const ects = modules.filter((m) => m.status === "abgeschlossen").reduce((a, m) => a + m.ects, 0)

  return (
    <Page>
      <PageHeader
        title="Meine Module"
        description={`${modules.filter((m) => m.status === "aktiv").length} aktiv · ${ects} ECTS abgeschlossen`}
        actions={<Button onClick={() => openDialog({ kind: "module" })}><Plus /> Neues Modul</Button>}
      />
      <div className="mb-5">
        <Segmented<Filter> value={filter} onChange={setFilter} options={[
          { value: "aktiv", label: "Aktiv" }, { value: "alle", label: "Alle" }, { value: "abgeschlossen", label: "Abgeschlossen" }, { value: "archiviert", label: "Archiv" },
        ]} />
      </div>
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-48" />)}</div>
      ) : shown.length === 0 ? (
        <EmptyState icon={GraduationCap} title="Keine Module in dieser Ansicht" text="Lege ein Modul an, um Aufgaben, Dateien und Notizen zu bündeln."
          action={<Button size="sm" onClick={() => openDialog({ kind: "module" })}><Plus /> Modul anlegen</Button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((m) => {
            const open = tasks.filter((t) => t.module_id === m.id && t.status !== "erledigt" && !t.archived).length
            const sem = semesters.find((s) => s.id === m.semester_id)
            return (
              <Link key={m.id} href={`/module/${m.id}`} className="surface surface-hover group relative overflow-hidden p-5 hover:-translate-y-0.5">
                <div className="pointer-events-none absolute -top-16 -right-16 size-40 rounded-full opacity-40 blur-3xl transition-opacity group-hover:opacity-70" style={{ background: `${m.color}40` }} />
                <div className="flex items-start gap-3">
                  <ModuleIcon module={m} size="lg" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{m.name}</p>
                    <p className="text-xs text-muted-foreground">{[m.code, m.lecturer].filter(Boolean).join(" · ")}</p>
                  </div>
                  <ArrowUpRight className="size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
                <p className="mt-3 line-clamp-2 min-h-10 text-sm text-muted-foreground">{m.description || "Keine Beschreibung"}</p>
                <div className="mt-4 flex items-center gap-2">
                  <Progress value={m.progress} color={m.color} />
                  <span className="text-xs tabular-nums text-muted-foreground">{m.progress}&nbsp;%</span>
                </div>
                <div className="mt-3"><UnderstandingBar files={moduleLectureFiles(docs, m.id)} compact /></div>
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <Badge className="bg-muted text-muted-foreground">{MODULE_STATUS[m.status as ModuleStatus]}</Badge>
                  <span>{m.ects} ECTS</span>
                  <span>· {open} offen</span>
                  {m.exam_date && daysUntil(m.exam_date) >= 0 && <span>· Prüfung {fmtDate(m.exam_date)}</span>}
                  {sem && <span className="ml-auto truncate">{sem.name}</span>}
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </Page>
  )
}
