"use client"

import Link from "next/link"
import { Archive, ArchiveRestore, CalendarRange, Pencil, Plus, Star } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Badge, EmptyState, Page, PageHeader, Progress, Skeleton } from "@/components/common"
import { setCurrentSemester } from "@/components/forms/semester-form"
import { fmtDate } from "@/lib/dates"
import { updateRow, useTable } from "@/lib/db/store"
import { ectsSummary, fmtGrade, gradeAverage } from "@/lib/semester"
import { openDialog } from "@/lib/ui"
import { cn } from "@/lib/utils"

export default function SemestersPage() {
  const { rows: semesters, loading } = useTable("semesters")
  const { rows: modules } = useTable("modules")
  const sorted = [...semesters].sort((a, b) => b.start_date.localeCompare(a.start_date))
  const all = ectsSummary(modules)
  const avg = gradeAverage(modules)

  return (
    <Page className="max-w-5xl">
      <PageHeader title="Semesterplanung" description={`${all.done} von ${all.total} ECTS abgeschlossen · Notenschnitt ${fmtGrade(avg)} (gewichtet nach ECTS)`}
        actions={<Button onClick={() => openDialog({ kind: "semester" })}><Plus /> Neues Semester</Button>} />
      {loading ? <Skeleton className="h-40" /> : !semesters.length ? (
        <div className="surface p-8"><EmptyState icon={CalendarRange} title="Noch kein Semester" action={<Button size="sm" onClick={() => openDialog({ kind: "semester" })}><Plus /> Semester anlegen</Button>} /></div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {sorted.map((s) => {
            const mods = modules.filter((m) => m.semester_id === s.id)
            const e = ectsSummary(mods)
            return (
              <div key={s.id} className={cn("surface flex flex-col p-5", s.archived && "opacity-70")}>
                <div className="flex items-start gap-2">
                  <Link href={`/semester/${s.id}`} className="min-w-0 flex-1 font-medium hover:underline">{s.name}</Link>
                  {s.is_current && <Badge className="bg-primary/15 text-primary">Aktuell</Badge>}
                  {s.archived && <Badge className="bg-muted text-muted-foreground">Archiviert</Badge>}
                </div>
                <p className="text-xs text-muted-foreground">{fmtDate(s.start_date, { day: "2-digit", month: "short", year: "numeric" })} – {fmtDate(s.end_date, { day: "2-digit", month: "short", year: "numeric" })}</p>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div><p className="text-lg font-semibold tabular-nums">{mods.length}</p><p className="text-[11px] text-muted-foreground">Module</p></div>
                  <div><p className="text-lg font-semibold tabular-nums">{e.done}/{e.total}</p><p className="text-[11px] text-muted-foreground">ECTS</p></div>
                  <div><p className="text-lg font-semibold tabular-nums">{fmtGrade(gradeAverage(mods))}</p><p className="text-[11px] text-muted-foreground">Schnitt</p></div>
                </div>
                <Progress className="mt-3" value={e.total ? (e.done / e.total) * 100 : 0} />
                <div className="mt-4 flex flex-wrap gap-1">
                  <Button size="sm" variant="outline" asChild><Link href={`/semester/${s.id}`}>Öffnen</Link></Button>
                  {!s.is_current && !s.archived && <Button size="sm" variant="ghost" onClick={() => void setCurrentSemester(s.id)}><Star /> Als aktuell</Button>}
                  <Button size="sm" variant="ghost" onClick={async () => {
                    await updateRow("semesters", s.id, { archived: !s.archived, is_current: s.archived ? s.is_current : false })
                    toast.success(s.archived ? "Semester wiederhergestellt" : "Semester archiviert", { description: s.archived ? undefined : "Alle Unterlagen bleiben erhalten und sind im Archiv erreichbar." })
                  }}>{s.archived ? <><ArchiveRestore /> Wiederherstellen</> : <><Archive /> Archivieren</>}</Button>
                  <Button size="icon" variant="ghost" className="ml-auto" aria-label="Semester bearbeiten" onClick={() => openDialog({ kind: "semester", initial: s })}><Pencil /></Button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </Page>
  )
}
