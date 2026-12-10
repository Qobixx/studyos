"use client"

import Link from "next/link"
import { useTheme } from "next-themes"
import {
  Bell, CalendarPlus, CheckSquare, FlaskConical, GraduationCap, LogOut, Menu, Moon, NotebookPen, Plus, Search, Settings, Sun, Upload,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useTable } from "@/lib/db/store"
import { markRead, useNotifications } from "@/lib/notifications"
import { openDialog } from "@/lib/ui"
import { signOut, type AuthState } from "@/lib/auth"
import { cn } from "@/lib/utils"
import { TimerChip } from "@/components/timer/timer"

function Notifications() {
  const { items, unread } = useNotifications()
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={`Benachrichtigungen (${unread} ungelesen)`}>
          <Bell />
          {unread > 0 && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary ring-2 ring-background" />}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="text-sm font-medium">Benachrichtigungen</p>
          {unread > 0 && (
            <button className="text-xs text-muted-foreground hover:text-foreground" onClick={() => markRead(items.map((i) => i.key))}>
              Alle als gelesen markieren
            </button>
          )}
        </div>
        <div className="max-h-96 overflow-y-auto p-1.5">
          {items.length === 0 && <p className="px-3 py-8 text-center text-sm text-muted-foreground">Alles erledigt. Keine Benachrichtigungen.</p>}
          {items.map((n) => (
            <Link key={n.key} href={n.href} onClick={() => markRead([n.key])} className={cn("flex gap-3 rounded-lg px-3 py-2.5 hover:bg-muted/60", n.read && "opacity-55")}>
              <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", { danger: "bg-destructive", warning: "bg-warning", info: "bg-sky-400" }[n.tone], n.read && "bg-muted-foreground/40")} />
              <span className="min-w-0">
                <span className="block truncate text-[13px]">{n.title}</span>
                <span className="block text-xs text-muted-foreground">{n.detail}</span>
              </span>
            </Link>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}

export function Topbar({ auth, onMenu }: { auth: AuthState; onMenu: () => void }) {
  const { resolvedTheme, setTheme } = useTheme()
  const { rows: semesters } = useTable("semesters")
  const { rows: modules } = useTable("modules")
  const current = semesters.find((s) => s.is_current)
  const hasDemo = modules.some((m) => m.is_demo)
  const isMac = typeof navigator !== "undefined" && /Mac/.test(navigator.platform)

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-background/75 px-3 backdrop-blur-xl md:px-5">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onMenu} aria-label="Menü öffnen">
        <Menu />
      </Button>

      <button
        onClick={() => openDialog({ kind: "palette" })}
        className="flex h-8 w-full min-w-0 max-w-md items-center gap-2 rounded-lg border bg-muted/40 px-3 text-sm text-muted-foreground transition-colors hover:border-foreground/15 hover:bg-muted/70"
      >
        <Search className="size-4" />
        <span className="flex-1 truncate text-left">Suchen oder Befehl ausführen…</span>
        <span className="kbd hidden sm:inline-flex">{isMac ? "⌘" : "Strg"} K</span>
      </button>

      <div className="ml-auto flex shrink-0 items-center gap-1">
        {hasDemo && (
          <Link href="/einstellungen" className="hidden items-center gap-1.5 rounded-md border border-warning/25 bg-warning/10 px-2 py-1 text-[11px] font-medium text-warning lg:flex" title="Demodaten können in den Einstellungen entfernt werden">
            <FlaskConical className="size-3" /> Demodaten
          </Link>
        )}
        {current && (
          <span className="hidden items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] text-muted-foreground lg:flex">
            <GraduationCap className="size-3" /> {current.name}
          </span>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" className="ml-1 gap-1 bg-gradient-to-b from-primary to-indigo-600 shadow-[0_0_0_1px_rgb(255_255_255/0.08)_inset]">
              <Plus /> <span className="hidden sm:inline">Neu</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuLabel className="text-xs text-muted-foreground">Quick Add</DropdownMenuLabel>
            <DropdownMenuItem onSelect={() => openDialog({ kind: "task" })}><CheckSquare /> Aufgabe</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => openDialog({ kind: "note" })}><NotebookPen /> Notiz</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => openDialog({ kind: "event" })}><CalendarPlus /> Termin</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => openDialog({ kind: "module" })}><GraduationCap /> Modul</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => openDialog({ kind: "upload" })}><Upload /> Datei hochladen</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <TimerChip />
        <Notifications />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="ml-1 flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-slate-600 to-slate-800 text-xs font-semibold text-white ring-1 ring-white/10" aria-label="Profilmenü">
              {auth.status === "signed-in" ? auth.email.slice(0, 1).toUpperCase() : "J"}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <p className="text-sm">{auth.status === "signed-in" ? auth.email : "Lokales Profil"}</p>
              <p className="text-xs text-muted-foreground">{auth.status === "local" ? "Daten nur in diesem Browser" : "Mit Supabase synchronisiert"}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
              {resolvedTheme === "dark" ? <Sun /> : <Moon />} {resolvedTheme === "dark" ? "Light Mode" : "Dark Mode"}
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/einstellungen"><Settings /> Einstellungen <DropdownMenuShortcut>⌘,</DropdownMenuShortcut></Link>
            </DropdownMenuItem>
            {auth.status === "signed-in" && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void signOut()}><LogOut /> Abmelden</DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
