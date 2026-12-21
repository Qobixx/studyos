"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { PanelLeftClose, PanelLeftOpen } from "lucide-react"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { NAV, type NavItem } from "@/lib/nav"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

function isActive(pathname: string, item: NavItem) {
  const path = item.href.split("?")[0]
  if (item.href.includes("?")) return false
  return path === "/" ? pathname === "/" : pathname === path || pathname.startsWith(`${path}/`)
}

export function Sidebar({ collapsed, onToggle, onNavigate }: { collapsed: boolean; onToggle?: () => void; onNavigate?: () => void }) {
  const pathname = usePathname()
  return (
    <aside
      className={cn(
        "flex h-full flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-out",
        collapsed ? "w-[60px]" : "w-[248px]",
      )}
    >
      <div className={cn("flex h-14 items-center gap-2.5 px-4", collapsed && "justify-center px-0")}>
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny static logo, same file as the app icon */}
        <img src="/icons/icon-64.png" alt="" width={28} height={28} className="size-7 shrink-0 rounded-lg shadow-[0_0_20px_-4px] shadow-violet-500/60" />
        {!collapsed && <span className="text-[15px] font-semibold tracking-tight text-foreground">StudyOS</span>}
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 pb-4" aria-label="Hauptnavigation">
        {NAV.map((section) => (
          <div key={section.title} className="mt-4 first:mt-1">
            {!collapsed ? (
              <p className="mb-1 px-2.5 text-[10.5px] font-medium tracking-[0.08em] text-muted-foreground/70 uppercase">{section.title}</p>
            ) : (
              <div className="mx-auto mb-2 h-px w-6 bg-sidebar-border" />
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active = isActive(pathname, item)
                const link = (
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      "group relative flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition-colors",
                      active ? "text-sidebar-accent-foreground" : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                      collapsed && "justify-center px-0",
                    )}
                  >
                    {active && (
                      <motion.span layoutId="nav-active" className="absolute inset-0 rounded-lg border border-white/5 bg-sidebar-accent" transition={{ duration: 0.2 }} />
                    )}
                    <item.icon className={cn("relative size-4 shrink-0", active ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
                    {!collapsed && <span className="relative truncate">{item.label}</span>}
                    {!collapsed && (item.phase || item.optional) && (
                      <span className="relative ml-auto rounded px-1 text-[10px] text-muted-foreground/70">{item.optional ? "optional" : "bald"}</span>
                    )}
                  </Link>
                )
                return (
                  <li key={item.href}>
                    {collapsed ? (
                      <Tooltip>
                        <TooltipTrigger asChild>{link}</TooltipTrigger>
                        <TooltipContent side="right">{item.label}</TooltipContent>
                      </Tooltip>
                    ) : (
                      link
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      {onToggle && (
        <button
          onClick={onToggle}
          className={cn("m-2.5 flex h-8 items-center gap-2 rounded-lg px-2.5 text-xs text-muted-foreground hover:bg-sidebar-accent hover:text-foreground", collapsed && "justify-center")}
          aria-label={collapsed ? "Sidebar ausklappen" : "Sidebar einklappen"}
        >
          {collapsed ? <PanelLeftOpen className="size-4" /> : <><PanelLeftClose className="size-4" /> Einklappen</>}
        </button>
      )}
    </aside>
  )
}
