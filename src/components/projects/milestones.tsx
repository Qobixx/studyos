"use client"

import { useState } from "react"
import { Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { daysUntil, fmtDate } from "@/lib/dates"
import { deleteRow, insertRow, updateRow, useTable } from "@/lib/db/store"
import { cn } from "@/lib/utils"

export function Milestones({ projectId }: { projectId: string }) {
  const { rows } = useTable("milestones")
  const list = rows.filter((m) => m.project_id === projectId).sort((a, b) => (a.position ?? 0) - (b.position ?? 0) || (a.due_date ?? "9").localeCompare(b.due_date ?? "9"))
  const [title, setTitle] = useState("")
  const [due, setDue] = useState("")
  return (
    <div>
      <ol className="space-y-1">
        {list.map((m) => {
          const late = !m.done && m.due_date && daysUntil(m.due_date) < 0
          return (
            <li key={m.id} className="group flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-muted/40">
              <Checkbox checked={m.done} onCheckedChange={(v) => updateRow("milestones", m.id, { done: v === true })} aria-label={`${m.title} erledigt`} />
              <span className={cn("flex-1 text-sm", m.done && "text-muted-foreground line-through")}>{m.title}</span>
              {m.due_date && <span className={cn("text-xs tabular-nums text-muted-foreground", late && "text-destructive")}>{fmtDate(m.due_date)}</span>}
              <button aria-label={`${m.title} löschen`} onClick={() => deleteRow("milestones", m.id)} className="rounded p-1 text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-destructive focus:opacity-100"><Trash2 className="size-3.5" /></button>
            </li>
          )
        })}
        {!list.length && <li className="px-2 py-1 text-sm text-muted-foreground">Noch keine Meilensteine.</li>}
      </ol>
      <form className="mt-3 flex gap-2" onSubmit={async (e) => {
        e.preventDefault()
        if (!title.trim()) return
        await insertRow("milestones", { project_id: projectId, title: title.trim(), due_date: due || null, done: false, position: list.length })
        setTitle(""); setDue("")
      }}>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Neuer Meilenstein…" aria-label="Neuer Meilenstein" />
        <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} className="w-40" aria-label="Fällig am" />
        <Button type="submit" size="icon" variant="outline" aria-label="Meilenstein hinzufügen"><Plus /></Button>
      </form>
    </div>
  )
}
