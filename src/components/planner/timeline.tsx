"use client"

import { useDraggable, useDroppable } from "@dnd-kit/core"
import { Check, Coffee, Minus, Play, Plus, Trash2 } from "lucide-react"
import { useState } from "react"
import { PlanItemDialog } from "./plan-item-dialog"
import { useNow } from "@/components/timer/timer"
import { cn } from "@/lib/utils"
import type { Occurrence } from "@/lib/events"
import type { Module, PlanItem } from "@/lib/types"

export const DAY_START = 6 * 60
export const DAY_END = 23 * 60
export const SLOT = 30
const SLOT_PX = 30
const px = (min: number) => ((min - DAY_START) / SLOT) * SLOT_PX

export const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`

function Slot({ minute }: { minute: number }) {
  const { setNodeRef, isOver } = useDroppable({ id: `slot:${minute}` })
  return (
    <div ref={setNodeRef} style={{ height: SLOT_PX }} className={cn("border-t border-border/50", minute % 60 === 0 ? "border-border" : "border-dashed", isOver && "bg-primary/10")} />
  )
}

function Block({ item, module, onToggle, onResize, onDelete, onStart, onEdit }: {
  item: PlanItem
  module?: Module
  onEdit: () => void
  onToggle: () => void
  onResize: (delta: number) => void
  onDelete: () => void
  onStart: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: `item:${item.id}` })
  const color = item.kind === "pause" ? "#64748b" : module?.color ?? "#7072ff"
  const h = Math.max(SLOT_PX - 4, (item.duration_minutes / SLOT) * SLOT_PX - 4)
  return (
    <div
      ref={setNodeRef}
      style={{ top: px(item.start_minute) + 2, height: h, transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined, borderLeftColor: color, background: `${color}1f` }}
      className={cn("group absolute inset-x-1 overflow-hidden rounded-md border border-l-[3px] px-2 py-1 text-xs", isDragging && "z-30 shadow-xl ring-1 ring-primary/40", item.done && "opacity-55")}
    >
      <div {...attributes} {...listeners} onClick={onEdit} className="absolute inset-0 cursor-grab touch-manipulation active:cursor-grabbing" aria-label={`${item.title} bearbeiten oder verschieben`} />
      <div className="pointer-events-none relative flex items-start gap-1.5">
        {item.kind === "pause" && <Coffee className="mt-px size-3 shrink-0" />}
        <div className="min-w-0 flex-1">
          <p className={cn("truncate font-medium", item.done && "line-through")}>{item.title}</p>
          {h > 34 && <p className="text-[11px] text-muted-foreground tabular-nums">{hhmm(item.start_minute)}–{hhmm(item.start_minute + item.duration_minutes)} · {item.duration_minutes} min</p>}
        </div>
      </div>
      <div className="absolute top-0.5 right-0.5 flex gap-0.5 rounded-md bg-card/90 opacity-0 shadow-sm transition-opacity group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:hidden">
        {item.kind !== "pause" && !item.done && <button aria-label="Session starten" title="Im Study Mode starten" onClick={onStart} className="rounded p-1 hover:bg-muted"><Play className="size-3" /></button>}
        <button aria-label="Kürzer" onClick={() => onResize(-15)} className="rounded p-1 hover:bg-muted"><Minus className="size-3" /></button>
        <button aria-label="Länger" onClick={() => onResize(15)} className="rounded p-1 hover:bg-muted"><Plus className="size-3" /></button>
        <button aria-label={item.done ? "Als offen markieren" : "Als erledigt markieren"} onClick={onToggle} className="rounded p-1 hover:bg-muted"><Check className="size-3" /></button>
        <button aria-label="Entfernen" onClick={onDelete} className="rounded p-1 text-destructive hover:bg-muted"><Trash2 className="size-3" /></button>
      </div>
    </div>
  )
}

/** Day timeline: drop targets every 30 minutes, plan blocks on the left, calendar events on the right. */
export function Timeline({ items, events, modules, isToday, ...handlers }: {
  items: PlanItem[]
  events: Occurrence[]
  modules: Module[]
  isToday: boolean
  onToggle: (i: PlanItem) => void
  onResize: (i: PlanItem, delta: number) => void
  onDelete: (i: PlanItem) => void
  onStart: (i: PlanItem) => void
}) {
  const [editing, setEditing] = useState<string | null>(null)
  const editItem = items.find((i) => i.id === editing)
  const now = useNow(60_000, isToday)
  const d = new Date(now)
  const nowMin = d.getHours() * 60 + d.getMinutes()
  const slots: number[] = []
  for (let m = DAY_START; m < DAY_END; m += SLOT) slots.push(m)
  return (
    <div className="surface relative overflow-hidden">
      <div className="grid grid-cols-[48px_minmax(0,1fr)_minmax(0,0.6fr)] border-b text-[11px] text-muted-foreground">
        <span />
        <span className="px-2 py-2">Plan</span>
        <span className="border-l px-2 py-2">Termine</span>
      </div>
      <div className="relative grid grid-cols-[48px_minmax(0,1fr)_minmax(0,0.6fr)]">
        <div>
          {slots.map((m) => (
            <div key={m} style={{ height: SLOT_PX }} className="pr-2 text-right text-[10px] text-muted-foreground tabular-nums">{m % 60 === 0 ? hhmm(m) : ""}</div>
          ))}
        </div>
        <div className="relative">
          {slots.map((m) => <Slot key={m} minute={m} />)}
          {items.map((i) => (
            <Block key={i.id} item={i} module={modules.find((m) => m.id === i.module_id)}
              onToggle={() => handlers.onToggle(i)} onResize={(dlt) => handlers.onResize(i, dlt)} onDelete={() => handlers.onDelete(i)} onStart={() => handlers.onStart(i)} onEdit={() => setEditing(i.id)} />
          ))}
        </div>
        <div className="relative border-l">
          {slots.map((m) => <div key={m} style={{ height: SLOT_PX }} className={cn("border-t border-border/50", m % 60 === 0 ? "border-border" : "border-dashed")} />)}
          {events.map((o) => {
            const s = Math.max(DAY_START, o.start.getHours() * 60 + o.start.getMinutes())
            const e = Math.min(DAY_END, o.end.getHours() * 60 + o.end.getMinutes())
            const color = modules.find((m) => m.id === o.event.module_id)?.color ?? "#8a90a2"
            return e > s ? (
              <div key={`${o.event.id}-${o.start.toISOString()}`} style={{ top: px(s) + 2, height: Math.max(20, px(e) - px(s) - 4), borderLeftColor: color }}
                className="absolute inset-x-1 overflow-hidden rounded-md border border-l-[3px] bg-muted/40 px-2 py-1 text-[11px]">
                <p className="truncate font-medium">{o.event.title}</p>
                <p className="truncate text-muted-foreground">{hhmm(s)}–{hhmm(e)}{o.event.location && ` · ${o.event.location}`}</p>
              </div>
            ) : null
          })}
        </div>
        {editItem && <PlanItemDialog item={editItem} onClose={() => setEditing(null)}
          onToggle={() => handlers.onToggle(editItem)} onDelete={() => handlers.onDelete(editItem)} onStart={() => handlers.onStart(editItem)} />}
        {isToday && nowMin >= DAY_START && nowMin < DAY_END && (
          <div className="pointer-events-none absolute right-0 left-12 z-20 h-px bg-destructive" style={{ top: px(nowMin) }}>
            <span className="absolute -top-1 -left-1 size-2 rounded-full bg-destructive" />
          </div>
        )}
      </div>
    </div>
  )
}
