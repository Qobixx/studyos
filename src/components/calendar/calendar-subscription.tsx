"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { CalendarSync, Check, Copy, Loader2, RefreshCw } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { db } from "@/lib/db/store"
import { supabase } from "@/lib/db/supabase"
import { newFeedToken } from "@/lib/ics-export"

const feedUrl = (token: string) => `${window.location.origin}/api/calendar/${token}.ics`
const webcal = (url: string) => url.replace(/^https?:/, "webcal:")

/** Header button on the calendar page: jumps to the subscription card in the settings. */
export function CalendarSubscribeButton() {
  return (
    <Button variant="outline" asChild>
      <Link href="/einstellungen#kalender-abo"><CalendarSync /> Apple Kalender</Link>
    </Button>
  )
}

/** Creates and shows the secret subscription link (webcal://…) for Apple Kalender, Google Kalender and Outlook. */
export function CalendarSubscription() {
  const [token, setToken] = useState<string | null>(null)
  const [state, setState] = useState<"loading" | "ready" | "busy">("loading")
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (db.mode !== "supabase") return
    let alive = true
    void (async () => {
      try {
        const { data, error } = await (await supabase()).from("calendar_feeds").select("token").maybeSingle()
        if (error) throw new Error(error.message)
        if (alive) setToken(data?.token ?? null)
      } catch (e) {
        toast.error("Kalender-Abo konnte nicht geladen werden", { description: (e as Error).message })
      } finally {
        if (alive) setState("ready")
      }
    })()
    return () => { alive = false }
  }, [])

  async function create(renew: boolean) {
    if (renew && !confirm("Neuen Link erzeugen? Der alte Link funktioniert danach nicht mehr – abonnierte Kalender musst du neu einrichten.")) return
    setState("busy")
    try {
      const client = await supabase()
      const { data: auth } = await client.auth.getUser()
      if (!auth.user) throw new Error("Nicht angemeldet")
      const next = newFeedToken()
      const { error } = await client.from("calendar_feeds").upsert({ user_id: auth.user.id, token: next })
      if (error) throw new Error(error.message)
      setToken(next)
      toast.success(renew ? "Neuer Link erzeugt" : "Kalender-Link erstellt")
    } catch (e) {
      toast.error("Link konnte nicht erstellt werden", { description: (e as Error).message })
    } finally {
      setState("ready")
    }
  }

  if (db.mode !== "supabase") {
    return <p className="text-sm text-muted-foreground">Das Kalender-Abo braucht die Online-Version mit Supabase: Im lokalen Modus liegen die Daten nur in diesem Browser, dein Kalender kann sie nicht abrufen.</p>
  }
  if (state === "loading") return <Loader2 className="size-4 animate-spin text-muted-foreground" />

  if (!token) {
    return (
      <div className="space-y-3 text-sm">
        <p className="text-muted-foreground">Dein Stundenplan, alle Termine, offene Aufgaben mit Fälligkeitsdatum, Abgaben und Prüfungen erscheinen automatisch in deinem Kalender (iPhone, iPad, Mac – auch Google Kalender und Outlook). Änderungen in StudyOS kommen von selbst nach, erledigte Aufgaben verschwinden.</p>
        <Button onClick={() => create(false)} disabled={state === "busy"}>{state === "busy" ? <Loader2 className="animate-spin" /> : <CalendarSync />} Kalender-Link erstellen</Button>
      </div>
    )
  }

  const url = feedUrl(token)
  return (
    <div className="space-y-3 text-sm">
      <div className="flex flex-wrap gap-2">
        <Button asChild><a href={webcal(url)}><CalendarSync /> In Apple Kalender abonnieren</a></Button>
        <Button variant="outline" onClick={async () => { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500) }}>
          {copied ? <Check /> : <Copy />} Link kopieren
        </Button>
        <Button variant="ghost" onClick={() => create(true)} disabled={state === "busy"}>{state === "busy" ? <Loader2 className="animate-spin" /> : <RefreshCw />} Neuen Link erzeugen</Button>
      </div>
      <Input readOnly value={url} onFocus={(e) => e.target.select()} className="font-mono text-xs" />
      <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
        <li><b>iPhone/iPad:</b> Diese Seite in Safari öffnen und „In Apple Kalender abonnieren“ tippen. Oder: Einstellungen → Apps → Kalender → Accounts → Account hinzufügen → Andere → Kalenderabo hinzufügen → Link einfügen.</li>
        <li><b>Mac:</b> Kalender-App → Ablage → Neues Kalenderabonnement → Link einfügen. Bei „Speicherort“ iCloud wählen (dann erscheint das Abo auch auf dem iPhone) und „Aktualisieren“ auf „Alle 5 Minuten“ oder „Stündlich“ stellen.</li>
        <li>Der Link ist geheim: Wer ihn hat, sieht deine Termine. Falls er in falsche Hände gerät, „Neuen Link erzeugen“.</li>
      </ul>
    </div>
  )
}
