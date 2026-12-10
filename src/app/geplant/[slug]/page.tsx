"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { Check, Sparkles } from "lucide-react"
import { Page } from "@/components/common"
import { ALL_NAV } from "@/lib/nav"

/** Honest placeholder for roadmap areas: says what is planned and when, instead of showing a fake UI. */
export default function PlannedPage() {
  const { slug } = useParams<{ slug: string }>()
  const item = ALL_NAV.find((n) => n.href === `/geplant/${slug}`)
  if (!item) return <Page><p className="text-sm text-muted-foreground">Seite nicht gefunden.</p></Page>
  return (
    <Page className="max-w-2xl">
      <div className="surface relative mt-10 overflow-hidden p-8">
        <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-primary/15 blur-3xl" />
        <div className="relative">
          <span className="inline-flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><item.icon className="size-5" /></span>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight">{item.label}</h1>
          <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-muted-foreground"><Sparkles className="size-3.5" /> {item.optional ? "Optional – nicht eingerichtet" : `Geplant für Phase ${item.phase}`}</p>
          <p className="mt-4 text-sm text-foreground/80">{item.optional ? "Dieser Bereich ist bewusst nicht gebaut, weil er einen kostenpflichtigen KI-Dienst braucht. Er lässt sich später ergänzen:" : "Dieser Bereich ist noch nicht gebaut. Damit nichts vorgetäuscht wird, siehst du hier, was kommt:"}</p>
          <ul className="mt-3 space-y-2">
            {item.planned?.map((p) => <li key={p} className="flex items-start gap-2 text-sm"><Check className="mt-0.5 size-4 shrink-0 text-muted-foreground" />{p}</li>)}
          </ul>
          <Link href="/" className="mt-6 inline-block text-sm text-primary hover:underline">Zurück zum Dashboard</Link>
        </div>
      </div>
    </Page>
  )
}
