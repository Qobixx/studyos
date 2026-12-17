import { createClient } from "@supabase/supabase-js"
import { buildFeed, type FeedData } from "@/lib/ics-export"

// Calendar subscription feed: GET /api/calendar/<token>.ics
// Calendar apps fetch this without a login. The secret token is the only credential; the Supabase function
// calendar_feed() (security definer) returns only the data of the user who owns the token.

const plain = (status: number, text: string) =>
  new Response(text, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } })

export async function GET(request: Request, { params }: { params: Promise<{ file: string }> }) {
  const token = (await params).file.replace(/\.ics$/i, "").toLowerCase()
  if (!/^[0-9a-f]{48,128}$/.test(token)) return plain(404, "Kalender nicht gefunden")

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return plain(503, "Supabase ist nicht konfiguriert")

  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data, error } = await supabase.rpc("calendar_feed", { p_token: token })
  if (error) return plain(502, "Kalender konnte nicht geladen werden")
  if (!data) return plain(404, "Kalender nicht gefunden (Link wurde vielleicht neu erzeugt)")

  const ics = buildFeed(data as FeedData, { appUrl: new URL(request.url).origin })
  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="studyos.ics"',
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  })
}
