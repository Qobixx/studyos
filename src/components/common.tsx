"use client"

import { motion } from "framer-motion"
import type { LucideIcon } from "lucide-react"
import { Trash2 } from "lucide-react"
import type * as React from "react"
import { createElement, useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { moduleIcon, PRIORITY } from "@/lib/meta"
import type { Module, Priority } from "@/lib/types"

export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={cn("mx-auto w-full max-w-[1400px] px-4 py-6 md:px-8 md:py-8", className)}
    >
      {children}
    </motion.div>
  )
}

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function Card({ children, className, title, icon: Icon, action }: {
  children: ReactNode; className?: string; title?: string; icon?: LucideIcon; action?: ReactNode
}) {
  return (
    <section className={cn("surface p-5", className)}>
      {title && (
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-medium text-foreground/90">
            {Icon && <Icon className="size-4 text-muted-foreground" />}
            {title}
          </h2>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function EmptyState({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-6 py-10 text-center">
      <div className="mb-1 rounded-xl border bg-muted/50 p-2.5">
        <Icon className="size-5 text-muted-foreground" />
      </div>
      <p className="text-sm font-medium">{title}</p>
      {text && <p className="max-w-sm text-xs text-muted-foreground">{text}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

export function Progress({ value, color, className }: { value: number; color?: string; className?: string }) {
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-muted", className)} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <motion.div
        className="h-full rounded-full bg-primary"
        style={color ? { background: color } : undefined}
        initial={{ width: 0 }}
        animate={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      />
    </div>
  )
}

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap", className)}>{children}</span>
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <Badge className={PRIORITY[priority].className}>{PRIORITY[priority].label}</Badge>
}

export function ModuleIcon({ module, size = "md" }: { module: Pick<Module, "icon" | "color">; size?: "sm" | "md" | "lg" }) {
  const box = { sm: "size-6 rounded-md", md: "size-8 rounded-lg", lg: "size-11 rounded-xl" }[size]
  const icon = { sm: "size-3.5", md: "size-4", lg: "size-5" }[size]
  return (
    <span className={cn("inline-flex shrink-0 items-center justify-center", box)} style={{ background: `${module.color}1f`, color: module.color }}>
      {createElement(moduleIcon(module.icon), { className: icon })}
    </span>
  )
}

export function ModuleTag({ module }: { module?: Pick<Module, "name" | "color"> }) {
  if (!module) return null
  return (
    <span className="inline-flex max-w-[180px] items-center gap-1.5 truncate text-xs text-muted-foreground">
      <span className="size-2 shrink-0 rounded-full" style={{ background: module.color }} />
      <span className="truncate">{module.name}</span>
    </span>
  )
}

export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-muted/60", className)} />
}

export function DeleteButton({ onConfirm, label = "Löschen", text = "Dieser Eintrag wird dauerhaft gelöscht." }: {
  onConfirm: () => void | Promise<void>; label?: string; text?: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive">
          <Trash2 /> {label}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 text-sm">
        <p className="mb-3 text-muted-foreground">{text}</p>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>Abbrechen</Button>
          <Button variant="destructive" size="sm" onClick={async () => { setOpen(false); await onConfirm() }}>Löschen</Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

export function Segmented<T extends string>({ value, onChange, options }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: string; icon?: LucideIcon }[]
}) {
  return (
    <div className="inline-flex max-w-full overflow-x-auto rounded-lg border bg-muted/40 p-0.5 [scrollbar-width:none]" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "relative flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground",
            value === o.value && "text-foreground",
          )}
        >
          {value === o.value && (
            <motion.span layoutId={`seg-${options.map((x) => x.value).join()}`} className="absolute inset-0 rounded-md border bg-card shadow-sm" transition={{ duration: 0.2 }} />
          )}
          <span className="relative flex items-center gap-1.5">
            {o.icon && <o.icon className="size-3.5" />}
            {o.label}
          </span>
        </button>
      ))}
    </div>
  )
}

export function NativeSelect({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30 [&>option]:bg-popover",
        className,
      )}
      {...props}
    />
  )
}

/** Module <select> used across forms. Empty value = no module. */
export function ModuleSelect({ value, onChange, modules, emptyLabel = "Kein Modul" }: {
  value: string | null; onChange: (id: string | null) => void; modules: Module[]; emptyLabel?: string
}) {
  return (
    <NativeSelect value={value ?? ""} onChange={(e) => onChange(e.target.value || null)}>
      <option value="">{emptyLabel}</option>
      {modules.filter((m) => m.status !== "archiviert" || m.id === value).map((m) => (
        <option key={m.id} value={m.id}>{m.name}</option>
      ))}
    </NativeSelect>
  )
}
