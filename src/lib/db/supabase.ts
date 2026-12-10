import type { SupabaseClient } from "@supabase/supabase-js"
import type { BaseRow } from "@/lib/types"
import type { Adapter } from "./adapter"

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export const supabaseConfigured = Boolean(url && anonKey)

let client: Promise<SupabaseClient> | null = null
/** Loaded on first use, so the local mode does not download the Supabase SDK. */
export function supabase(): Promise<SupabaseClient> {
  if (!supabaseConfigured) return Promise.reject(new Error("Supabase ist nicht konfiguriert (.env.local fehlt)"))
  client ??= import("@supabase/ssr").then((m) => m.createBrowserClient(url!, anonKey!))
  return client
}

export const BUCKET = "documents"

function check<T>({ data, error }: { data: T | null; error: { message: string } | null }): T {
  if (error) throw new Error(error.message)
  return data as T
}

// user_id is filled by the column default auth.uid(); RLS limits every query to the signed-in user.
export const supabaseAdapter: Adapter = {
  mode: "supabase",
  async list(table) {
    return check(await (await supabase()).from(table).select("*").order("created_at")) as BaseRow[]
  },
  async insert(table, row) {
    return check(await (await supabase()).from(table).insert(row).select().single()) as BaseRow
  },
  async update(table, id, patch) {
    return check(await (await supabase()).from(table).update(patch).eq("id", id).select().single()) as BaseRow
  },
  async remove(table, id) {
    check(await (await supabase()).from(table).delete().eq("id", id))
  },
  async removeDemo(table) {
    check(await (await supabase()).from(table).delete().eq("is_demo", true))
  },
  async uploadFile(path, file) {
    const { data } = await (await supabase()).auth.getUser()
    if (!data.user) throw new Error("Nicht angemeldet")
    check(await (await supabase()).storage.from(BUCKET).upload(`${data.user.id}/${path}`, file, { contentType: file.type }))
  },
  async fileUrl(path) {
    const { data } = await (await supabase()).auth.getUser()
    const res = check(await (await supabase()).storage.from(BUCKET).createSignedUrl(`${data.user?.id}/${path}`, 600))
    return res.signedUrl
  },
  async removeFile(path) {
    const { data } = await (await supabase()).auth.getUser()
    check(await (await supabase()).storage.from(BUCKET).remove([`${data.user?.id}/${path}`]))
  },
}
