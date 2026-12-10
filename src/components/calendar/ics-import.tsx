"use client"

import { CalendarPlus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { cachedRows, insertRow } from "@/lib/db/store"
import { parseIcs } from "@/lib/ics"

/** Imports a .ics file (e.g. exported from the university's timetable) as calendar events. */
export function IcsImportButton() {
  const run = async (file: File) => {
    try {
      const events = parseIcs(await file.text())
      if (!events.length) return toast.error("Keine Termine in der Datei gefunden")
      const existing = new Set(cachedRows("events").map((e) => `${e.title}|${e.start_at}`))
      let added = 0
      for (const e of events) {
        if (existing.has(`${e.title}|${e.start_at}`)) continue
        await insertRow("events", { ...e, module_id: null, lecturer: "" })
        added++
      }
      toast.success(`${added} Termine importiert`, { description: added < events.length ? `${events.length - added} waren schon vorhanden.` : "Ordne sie bei Bedarf einem Modul zu." })
    } catch (err) {
      toast.error("ICS-Import fehlgeschlagen", { description: (err as Error).message })
    }
  }
  return (
    <Button variant="outline" asChild>
      <label className="cursor-pointer">
        <CalendarPlus /> ICS importieren
        <input type="file" accept=".ics,text/calendar" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void run(f) }} />
      </label>
    </Button>
  )
}
