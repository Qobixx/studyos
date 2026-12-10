"use client"

import { addDays, fmtTime, sameDay } from "@/lib/dates"
import { cn } from "@/lib/utils"
import type { Occurrence } from "@/lib/events"
import type { Module } from "@/lib/types"
import { WEEKDAYS } from "./month-grid"

const START = 7
const END = 21
const HOUR = 52 // px

/** Time grid for 1–7 days. `showDates=false` turns it into a timetable (Stundenplan). */
export function WeekGrid({ start, days = 7, items, modules, onItemClick, onSlotClick, showDates = true }: {
  start: Date; days?: number; items: Occurrence[]; modules: Module[]
  onItemClick: (o: Occurrence) => void; onSlotClick?: (d: Date) => void; showDates?: boolean
}) {
  const cols = Array.from({ length: days }, (_, i) => addDays(start, i))
  const today = new Date()
  const color = (o: Occurrence) => modules.find((m) => m.id === o.event.module_id)?.color ?? "#8a90a2"
  return (
    <div className="surface overflow-hidden">
      <div className="grid border-b" style={{ gridTemplateColumns: `52px repeat(${days}, 1fr)` }}>
        <div />
        {cols.map((d) => (
          <div key={d.toISOString()} className="border-l px-2 py-2 text-center">
            <p className="text-xs text-muted-foreground">{WEEKDAYS[(d.getDay() + 6) % 7]}</p>
            {showDates && (
              <p className={cn("mx-auto mt-0.5 flex size-7 items-center justify-center rounded-full text-sm tabular-nums", sameDay(d, today) && "bg-primary font-semibold text-primary-foreground")}>{d.getDate()}</p>
            )}
          </div>
        ))}
      </div>
      <div className="max-h-[640px] overflow-y-auto">
        <div className="relative grid" style={{ gridTemplateColumns: `52px repeat(${days}, 1fr)`, height: (END - START) * HOUR }}>
          <div>
            {Array.from({ length: END - START }, (_, i) => (
              <div key={i} className="pr-2 text-right text-[10px] text-muted-foreground tabular-nums" style={{ height: HOUR }}>{String(START + i).padStart(2, "0")}:00</div>
            ))}
          </div>
          {cols.map((d) => (
            <div key={d.toISOString()} className="relative border-l">
              {Array.from({ length: END - START }, (_, i) => (
                <div
                  key={i}
                  className="border-b border-border/40 hover:bg-muted/20"
                  style={{ height: HOUR }}
                  onDoubleClick={() => { const s = new Date(d); s.setHours(START + i, 0, 0, 0); onSlotClick?.(s) }}
                />
              ))}
              {items.filter((o) => sameDay(o.start, d)).map((o) => {
                const top = Math.max(0, (o.start.getHours() + o.start.getMinutes() / 60 - START) * HOUR)
                const height = Math.max(22, ((o.end.getTime() - o.start.getTime()) / 3_600_000) * HOUR - 2)
                const c = color(o)
                return (
                  <button
                    key={o.event.id + o.start.toISOString()}
                    onClick={() => onItemClick(o)}
                    className="absolute inset-x-1 overflow-hidden rounded-md border-l-2 px-1.5 py-1 text-left text-[11px] leading-tight transition hover:brightness-125"
                    style={{ top, height, background: `${c}24`, borderColor: c }}
                  >
                    <p className="truncate font-medium text-foreground">{o.event.title}</p>
                    <p className="truncate text-muted-foreground">{fmtTime(o.start.toISOString())}–{fmtTime(o.end.toISOString())}{o.event.location && ` · ${o.event.location}`}</p>
                  </button>
                )
              })}
              {showDates && sameDay(d, today) && today.getHours() >= START && today.getHours() < END && (
                <div className="pointer-events-none absolute inset-x-0 z-10 h-px bg-destructive" style={{ top: (today.getHours() + today.getMinutes() / 60 - START) * HOUR }}>
                  <span className="absolute -top-1 -left-1 size-2 rounded-full bg-destructive" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
