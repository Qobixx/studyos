"use client"

import { useState, type FormEvent } from "react"
import { Check, Play, RotateCcw, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { updateRow } from "@/lib/db/store"
import { cn } from "@/lib/utils"
import type { PlanItem } from "@/lib/types"
import { DAY_END, DAY_START, hhmm } from "./timeline"

const DURATIONS = [15, 30, 45, 60, 90, 120]

/** Tap-to-edit sheet for a plan block: works on touch, where the hover toolbar is unreachable. */
export function PlanItemDialog({ item, onClose, onToggle, onDelete, onStart }: {
  item: PlanItem
  onClose: () => void
  onToggle: () => void
  onDelete: () => void
  onStart: () => void
}) {
  const [title, setTitle] = useState(item.title)
  const [start, setStart] = useState(hhmm(item.start_minute))
  const [duration, setDuration] = useState(item.duration_minutes)
  const [h, m] = start.split(":").map(Number)
  const startMin = Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : item.start_minute
  const valid = startMin >= DAY_START && startMin + duration <= DAY_END && duration >= 5

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!valid) return
    await updateRow("plan_items", item.id, { title: title.trim() || item.title, start_minute: startMin, duration_minutes: duration })
    onClose()
  }
  const act = (fn: () => void) => () => { fn(); onClose() }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto p-5 sm:max-w-md" onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Block bearbeiten</DialogTitle>
          <DialogDescription className="tabular-nums">{valid ? `${hhmm(startMin)}–${hhmm(startMin + duration)} · ${duration} min` : `Nur zwischen ${hhmm(DAY_START)} und ${hhmm(DAY_END)} Uhr`}</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="pi-title">Titel</Label>
            <Input id="pi-title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="pi-start">Start</Label>
              <Input id="pi-start" type="time" step={300} value={start} onChange={(e) => setStart(e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="pi-dur">Dauer (min)</Label>
              <Input id="pi-dur" type="number" inputMode="numeric" min={5} max={DAY_END - DAY_START} step={5} value={duration} onChange={(e) => setDuration(Math.max(0, Math.round(Number(e.target.value) || 0)))} />
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Dauer wählen">
            {DURATIONS.map((d) => (
              <button key={d} type="button" onClick={() => setDuration(d)} aria-pressed={duration === d}
                className={cn("rounded-full border px-3 py-1.5 text-xs tabular-nums", duration === d ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground")}>
                {d < 60 ? `${d} min` : `${d / 60} h`.replace(".5", ",5")}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {item.kind !== "pause" && !item.done && <Button type="button" variant="outline" onClick={act(onStart)}><Play /> Fokus starten</Button>}
            <Button type="button" variant="outline" onClick={act(onToggle)}>{item.done ? <><RotateCcw /> Wieder offen</> : <><Check /> Erledigt</>}</Button>
            <Button type="button" variant="outline" className="text-destructive" onClick={act(onDelete)}><Trash2 /> Löschen</Button>
          </div>
          <div className="flex justify-end gap-2 border-t pt-4">
            <Button type="button" variant="ghost" onClick={onClose}>Abbrechen</Button>
            <Button type="submit" disabled={!valid}>Speichern</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
