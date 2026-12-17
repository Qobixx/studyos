"use client"

import { useState } from "react"
import { useTheme } from "next-themes"
import { CalendarSync, Cloud, Database, Download, Upload, FlaskConical, HardDrive, Keyboard, Loader2, Moon, Palette, Sun, User } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, Field, Page, PageHeader, Segmented } from "@/components/common"
import { ALL_TABLES, db, useTable } from "@/lib/db/store"
import { removeDemoData, seedDemoData } from "@/lib/demo"
import { importBackup } from "@/lib/backup-import"
import { CalendarSubscription } from "@/components/calendar/calendar-subscription"

export default function SettingsPage() {
  const { resolvedTheme, setTheme } = useTheme()
  const [name, setName] = useState(() => localStorage.getItem("studyos:name") ?? "")
  const [busy, setBusy] = useState<"demo" | "export" | "import" | null>(null)
  const { rows: modules } = useTable("modules")
  const hasDemo = modules.some((m) => m.is_demo)

  async function exportBackup() {
    setBusy("export")
    try {
      const data = Object.fromEntries(await Promise.all(ALL_TABLES.map(async (t) => [t, await db.list(t)] as const)))
      const a = document.createElement("a")
      a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: "StudyOS", version: 1, exported_at: new Date().toISOString(), data }, null, 2)], { type: "application/json" }))
      a.download = `studyos-backup-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(a.href)
    } catch (e) {
      toast.error("Export fehlgeschlagen", { description: (e as Error).message })
    } finally {
      setBusy(null)
    }
  }

  async function restore(file: File) {
    setBusy("import")
    try {
      const r = await importBackup(await file.text())
      toast.success("Backup eingespielt", { description: `${r.added} Einträge hinzugefügt, ${r.kept} waren schon vorhanden${r.skipped ? `, ${r.skipped} übersprungen (z. B. Dateien ohne gespeicherten Inhalt)` : ""}.` })
    } catch (e) {
      toast.error("Import fehlgeschlagen", { description: (e as Error).message })
    } finally {
      setBusy(null)
    }
  }

  async function toggleDemo() {
    setBusy("demo")
    try {
      if (hasDemo) { await removeDemoData(); toast.success("Demodaten entfernt") }
      else { await seedDemoData(); toast.success("Demodaten geladen") }
    } catch (e) {
      toast.error("Aktion fehlgeschlagen", { description: (e as Error).message })
    } finally {
      setBusy(null)
    }
  }

  return (
    <Page className="max-w-3xl">
      <PageHeader title="Einstellungen" />
      <div className="space-y-4">
        <Card title="Profil" icon={User}>
          <Field label="Anzeigename (für die Begrüßung)">
            <Input value={name} onChange={(e) => { setName(e.target.value); localStorage.setItem("studyos:name", e.target.value) }} placeholder="z. B. Jonas" className="max-w-xs" />
          </Field>
        </Card>

        <Card title="Darstellung" icon={Palette}>
          <Segmented value={resolvedTheme === "light" ? "light" : "dark"} onChange={setTheme} options={[{ value: "dark", label: "Dark", icon: Moon }, { value: "light", label: "Light", icon: Sun }]} />
        </Card>

        <Card title="Datenspeicher" icon={Database}>
          {db.mode === "supabase" ? (
            <p className="flex items-start gap-3 text-sm"><Cloud className="mt-0.5 size-4 shrink-0 text-success" />Verbunden mit Supabase. Deine Daten liegen in PostgreSQL (mit Row Level Security), Dateien im privaten Storage-Bucket.</p>
          ) : (
            <div className="space-y-2 text-sm">
              <p className="flex items-start gap-3"><HardDrive className="mt-0.5 size-4 shrink-0 text-warning" />Lokaler Modus: Daten werden nur in diesem Browser gespeichert (localStorage + IndexedDB). Nach dem Löschen der Browserdaten sind sie weg.</p>
              <p className="pl-7 text-muted-foreground">Für dauerhafte Speicherung mit Login: Supabase-Projekt anlegen, die SQL-Dateien in <code className="rounded bg-muted px-1">supabase/migrations/</code> (0001–0008) der Reihe nach ausführen und URL + Anon Key in <code className="rounded bg-muted px-1">.env.local</code> eintragen (siehe README).</p>
            </div>
          )}
        </Card>

        <div id="kalender-abo" className="scroll-mt-20">
          <Card title="Kalender-Abo (Apple Kalender)" icon={CalendarSync}>
            <CalendarSubscription />
          </Card>
        </div>

        <Card title="Demodaten" icon={FlaskConical}>
          <p className="mb-3 text-sm text-muted-foreground">
            {hasDemo ? "Beispielmodule, Aufgaben, Termine, Notizen und Lernzeiten sind als Demodaten markiert und lassen sich vollständig entfernen. Eigene Einträge bleiben erhalten." : "Keine Demodaten vorhanden. Du kannst sie zum Ausprobieren laden."}
          </p>
          <Button variant={hasDemo ? "destructive" : "outline"} onClick={toggleDemo} disabled={busy === "demo"}>
            {busy === "demo" && <Loader2 className="animate-spin" />}{hasDemo ? "Demodaten entfernen" : "Demodaten laden"}
          </Button>
        </Card>

        <Card title="Backup" icon={Download}>
          <p className="mb-3 text-sm text-muted-foreground">Exportiert alle Einträge als JSON. Hochgeladene Dateien sind nicht enthalten – die lädst du einzeln unter „Dateien“ herunter.</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={exportBackup} disabled={busy === "export"}>{busy === "export" ? <Loader2 className="animate-spin" /> : <Download />} Backup exportieren</Button>
            <Button variant="outline" asChild disabled={busy === "import"}>
              <label className="cursor-pointer">
                {busy === "import" ? <Loader2 className="animate-spin" /> : <Upload />} Backup importieren
                <input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void restore(f) }} />
              </label>
            </Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Der Import ergänzt nur: Nichts wird überschrieben oder gelöscht. Einträge, die hier noch existieren, werden übersprungen – ein Backup dieses Speichers lässt sich also gefahrlos erneut einspielen.</p>
        </Card>

        <Card title="Tastenkürzel" icon={Keyboard}>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            {[["⌘/Strg K", "Suche & Command Palette"], ["C", "Neue Aufgabe"], ["N", "Neue Notiz"], ["U", "Datei hochladen"], ["⌘/Strg ,", "Einstellungen"]].map(([k, v]) => (
              <div key={k} className="contents"><dt><span className="kbd">{k}</span></dt><dd className="text-muted-foreground">{v}</dd></div>
            ))}
          </dl>
        </Card>
      </div>
    </Page>
  )
}
