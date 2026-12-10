"use client"

import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react"
import { KNOWLEDGE_STATUS } from "@/lib/meta"
import type { KnowledgeLink, KnowledgePage, Module } from "@/lib/types"

interface Node { id: string; x: number; y: number; vx: number; vy: number; fixed?: boolean }
interface Edge { a: string; b: string; kind: "link" | "parent" }

const W = 1000
const H = 640

/**
 * Force-directed knowledge graph (no extra dependency): repulsion between all nodes, springs on edges,
 * weak pull towards the module's cluster. Drag nodes, pan the background, zoom with the wheel, click to open.
 */
export function KnowledgeGraph({ pages, links, modules, onOpen }: {
  pages: KnowledgePage[]
  links: KnowledgeLink[]
  modules: Module[]
  onOpen: (id: string) => void
}) {
  const edges = useMemo<Edge[]>(() => {
    const ids = new Set(pages.map((p) => p.id))
    return [
      ...links.filter((l) => ids.has(l.source_id) && ids.has(l.target_id)).map((l) => ({ a: l.source_id, b: l.target_id, kind: "link" as const })),
      ...pages.filter((p) => p.parent_id && ids.has(p.parent_id)).map((p) => ({ a: p.parent_id!, b: p.id, kind: "parent" as const })),
    ]
  }, [pages, links])
  const degree = useMemo(() => {
    const d = new Map<string, number>()
    edges.forEach((e) => { d.set(e.a, (d.get(e.a) ?? 0) + 1); d.set(e.b, (d.get(e.b) ?? 0) + 1) })
    return d
  }, [edges])
  const color = (p: KnowledgePage) => modules.find((m) => m.id === p.module_id)?.color ?? "#94a3b8"

  // Cluster centres: one per module on a circle.
  const centres = useMemo(() => {
    const keys = [...new Set(pages.map((p) => p.module_id ?? "none"))]
    return new Map(keys.map((k, i) => {
      const a = (i / keys.length) * Math.PI * 2
      const r = keys.length > 1 ? 200 : 0
      return [k, { x: W / 2 + Math.cos(a) * r * 1.3, y: H / 2 + Math.sin(a) * r * 0.8 }]
    }))
  }, [pages])

  const nodes = useRef(new Map<string, Node>())
  // Rendered positions: a snapshot of the simulation (refs must not be read during render).
  const [pos, setPos] = useState<Record<string, { x: number; y: number }>>({})
  const alpha = useRef(1)
  const raf = useRef(0)
  const [hover, setHover] = useState<string | null>(null)
  const [view, setView] = useState({ x: 0, y: 0, k: 1 })
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef<{ id?: string; px: number; py: number; moved: boolean } | null>(null)

  /** One simulation step. */
  const tick = () => {
    {
      const ns = [...nodes.current.values()]
      const a = alpha.current
      for (let i = 0; i < ns.length; i++) {
        for (let j = i + 1; j < ns.length; j++) {
          const n = ns[i], m = ns[j]
          let dx = n.x - m.x, dy = n.y - m.y
          const d2 = dx * dx + dy * dy || 0.01
          if (d2 > 90000) continue
          const f = (1800 / d2) * a
          dx *= f; dy *= f
          n.vx += dx; n.vy += dy; m.vx -= dx; m.vy -= dy
        }
      }
      for (const e of edges) {
        const n = nodes.current.get(e.a), m = nodes.current.get(e.b)
        if (!n || !m) continue
        const dx = m.x - n.x, dy = m.y - n.y
        const d = Math.hypot(dx, dy) || 1
        const f = ((d - (e.kind === "parent" ? 60 : 90)) / d) * 0.06 * a
        n.vx += dx * f; n.vy += dy * f; m.vx -= dx * f; m.vy -= dy * f
      }
      const pageById = new Map(pages.map((p) => [p.id, p]))
      for (const n of ns) {
        const c = centres.get(pageById.get(n.id)?.module_id ?? "none") ?? { x: W / 2, y: H / 2 }
        n.vx += (c.x - n.x) * 0.008 * a
        n.vy += (c.y - n.y) * 0.008 * a
        if (n.fixed) { n.vx = n.vy = 0; continue }
        n.vx *= 0.6; n.vy *= 0.6
        n.x += n.vx; n.y += n.vy
      }
      alpha.current *= 0.985
    }
  }
  const snapshot = () => setPos(Object.fromEntries([...nodes.current.values()].map((n) => [n.id, { x: n.x, y: n.y }])))
  /** Animated re-layout (while dragging). */
  const run = () => {
    cancelAnimationFrame(raf.current)
    const step = () => {
      tick()
      snapshot()
      if (alpha.current > 0.02) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
  }
  /** Zooms/pans so that all nodes are visible. */
  const fit = () => {
    const ns = [...nodes.current.values()]
    if (!ns.length) return
    const xs = ns.map((n) => n.x), ys = ns.map((n) => n.y)
    const [x0, x1, y0, y1] = [Math.min(...xs) - 70, Math.max(...xs) + 70, Math.min(...ys) - 30, Math.max(...ys) + 40]
    const k = Math.min(1.6, W / (x1 - x0), H / (y1 - y0))
    setView({ k, x: (W - (x0 + x1) * k) / 2, y: (H - (y0 + y1) * k) / 2 })
  }

  useEffect(() => {
    const next = new Map<string, Node>()
    pages.forEach((p, i) => {
      const c = centres.get(p.module_id ?? "none") ?? { x: W / 2, y: H / 2 }
      const a = i * 2.39996 // golden angle: deterministic spiral start, same layout on every visit
      const r = 12 * Math.sqrt(i + 1)
      next.set(p.id, nodes.current.get(p.id) ?? { id: p.id, x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r, vx: 0, vy: 0 })
    })
    nodes.current = next
    // Lay out synchronously (no visible jumping), then fit to the viewport.
    alpha.current = 1
    for (let i = 0; i < (next.size > 300 ? 120 : 300) && alpha.current > 0.02; i++) tick()
    snapshot()
    fit()
    return () => cancelAnimationFrame(raf.current)
  }, [pages, edges, centres]) // eslint-disable-line react-hooks/exhaustive-deps -- run() reads the latest refs

  /** Screen → graph coordinates. */
  const toGraph = (e: { clientX: number; clientY: number }) => {
    const r = svg.current!.getBoundingClientRect()
    const sx = ((e.clientX - r.left) / r.width) * W
    const sy = ((e.clientY - r.top) / r.height) * H
    return { x: (sx - view.x) / view.k, y: (sy - view.y) / view.k }
  }

  const onDown = (e: RPointerEvent, id?: string) => {
    e.stopPropagation()
    ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
    drag.current = { id, px: e.clientX, py: e.clientY, moved: false }
    if (id) nodes.current.get(id)!.fixed = true
  }
  const onMove = (e: RPointerEvent) => {
    const d = drag.current
    if (!d) return
    if (Math.abs(e.clientX - d.px) + Math.abs(e.clientY - d.py) > 3) d.moved = true
    if (d.id) {
      const n = nodes.current.get(d.id)!
      Object.assign(n, toGraph(e))
      alpha.current = Math.max(alpha.current, 0.3)
      run()
    } else {
      const r = svg.current!.getBoundingClientRect()
      setView((v) => ({ ...v, x: v.x + ((e.clientX - d.px) / r.width) * W, y: v.y + ((e.clientY - d.py) / r.height) * H }))
      d.px = e.clientX
      d.py = e.clientY
    }
  }
  const onUp = () => {
    const d = drag.current
    drag.current = null
    if (!d?.id) return
    nodes.current.get(d.id)!.fixed = false
    if (!d.moved) onOpen(d.id)
  }

  useEffect(() => {
    const el = svg.current
    if (!el) return
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      const sx = ((e.clientX - r.left) / r.width) * W
      const sy = ((e.clientY - r.top) / r.height) * H
      setView((v) => {
        const k = Math.min(3, Math.max(0.3, v.k * (e.deltaY < 0 ? 1.12 : 1 / 1.12)))
        return { k, x: sx - ((sx - v.x) / v.k) * k, y: sy - ((sy - v.y) / v.k) * k }
      })
    }
    el.addEventListener("wheel", wheel, { passive: false })
    return () => el.removeEventListener("wheel", wheel)
  }, [])

  const near = hover ? new Set([hover, ...edges.flatMap((e) => (e.a === hover ? [e.b] : e.b === hover ? [e.a] : []))]) : null

  return (
    <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="h-full w-full touch-none select-none" role="img" aria-label="Wissensgraph"
      onPointerDown={(e) => onDown(e)} onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={onUp}>
      <defs>
        <marker id="kg-arrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" fill="currentColor" className="text-muted-foreground" />
        </marker>
      </defs>
      <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
        {edges.map((e, i) => {
          const a = pos[e.a], b = pos[e.b]
          if (!a || !b) return null
          const lit = near && near.has(e.a) && near.has(e.b) && (e.a === hover || e.b === hover)
          const r = 5 + Math.min(8, (degree.get(e.b) ?? 0) * 1.5)
          const d = Math.hypot(b.x - a.x, b.y - a.y) || 1
          return (
            <line key={i} x1={a.x} y1={a.y} x2={b.x - ((b.x - a.x) / d) * (r + 2)} y2={b.y - ((b.y - a.y) / d) * (r + 2)}
              stroke="currentColor" strokeWidth={lit ? 1.6 : 1} strokeDasharray={e.kind === "parent" ? "3 4" : undefined}
              markerEnd={e.kind === "link" ? "url(#kg-arrow)" : undefined}
              className={lit ? "text-primary" : "text-border"} opacity={near && !lit ? 0.25 : 1} />
          )
        })}
        {pages.map((p) => {
          const n = pos[p.id]
          if (!n) return null
          const r = 5 + Math.min(8, (degree.get(p.id) ?? 0) * 1.5)
          const dim = near && !near.has(p.id)
          return (
            <g key={p.id} transform={`translate(${n.x} ${n.y})`} className="cursor-pointer" opacity={dim ? 0.25 : 1}
              onPointerDown={(e) => onDown(e, p.id)} onPointerEnter={() => setHover(p.id)} onPointerLeave={() => setHover(null)}>
              <circle r={r + 3} fill={color(p)} opacity={0.18} />
              <circle r={r} fill={color(p)} stroke={KNOWLEDGE_STATUS[p.status].color} strokeWidth={2.5} />
              <text y={r + 4 + 11 / view.k} textAnchor="middle" fontSize={Math.min(18, 11.5 / view.k)} className="fill-foreground" style={{ paintOrder: "stroke" }} stroke="var(--background)" strokeWidth={3}>
                {p.title.length > 26 ? `${p.title.slice(0, 25)}…` : p.title}
              </text>
              <title>{`${p.title} · ${KNOWLEDGE_STATUS[p.status].label}`}</title>
            </g>
          )
        })}
      </g>
    </svg>
  )
}
