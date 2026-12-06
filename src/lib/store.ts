// ─────────────────────────────────────────────────────────────────────────────
// Do Digitals — Data Store (Supabase ONLY)
// Supabase PostgreSQL is the permanent and only database. Every collection is
// a table with a JSONB `data` column; settings live in `site_settings`; media
// uploads go to Supabase Storage (`media` public bucket, `software-files`
// private bucket). There is no local file-store fallback.
// ─────────────────────────────────────────────────────────────────────────────

import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export type Collection =
  | 'users'
  | 'media'
  | 'services'
  | 'categories'
  | 'courses'
  | 'modules'
  | 'lessons'
  | 'enrollments'
  | 'progress'
  | 'payments'
  | 'messages'
  | 'testimonials'
  | 'faqs'
  | 'software'
  | 'software_requests'
  | 'ai_inquiries'
  | 'certificate_applications'
  | 'portfolio_projects'
  | 'portfolio_categories'
  | 'tools'

export const COLLECTION: Collection[] = [
  'users',
  'media',
  'services',
  'categories',
  'courses',
  'modules',
  'lessons',
  'enrollments',
  'progress',
  'payments',
  'messages',
  'testimonials',
  'faqs',
  'software',
  'software_requests',
  'ai_inquiries',
  'certificate_applications',
  'portfolio_projects',
  'portfolio_categories',
  'tools',
]

export interface BaseRecord {
  id: string
  createdAt: string
  updatedAt: string
  [key: string]: unknown
}

export interface SettingRow {
  key: string
  value: unknown
  updatedAt: string
}

// ─── Env detection ───────────────────────────────────────────────────────────

export const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || ''
export const SUPABASE_SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || ''

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_SERVICE_KEY)
}

export type StorageMode = 'supabase'

export function storageMode(): StorageMode {
  return 'supabase'
}

export type MediaBucket = 'media' | 'software-files' | 'certificates' | 'course-files'

// ─── Store interface ─────────────────────────────────────────────────────────

export interface DataStore {
  mode: StorageMode
  // collections
  // (generics are unconstrained: domain types are plain objects — the store
  // guarantees id/createdAt/updatedAt are added server-side)
  list<T>(collection: Collection): Promise<T[]>
  get<T>(collection: Collection, id: string): Promise<T | null>
  create<T>(collection: Collection, data: Omit<T, 'id' | 'createdAt' | 'updatedAt'> & Partial<BaseRecord>): Promise<T>
  update<T>(collection: Collection, id: string, patch: Partial<T>): Promise<T | null>
  remove(collection: Collection, id: string): Promise<boolean>
  removeWhere(collection: Collection, predicate: (r: Record<string, unknown>) => boolean): Promise<number>
  count(collection: Collection): Promise<number>
  /** Direct PostgREST client access (server-side only) — schema probes. */
  rawClient(): SupabaseClient
  // settings
  getSettings(): Promise<Record<string, unknown>>
  getSetting<T = unknown>(key: string): Promise<T | null>
  setSetting(key: string, value: unknown): Promise<void>
  // uploads (Supabase Storage)
  saveUpload(file: File, folder?: string, bucket?: MediaBucket): Promise<UploadResult>
  deleteUpload(bucket: MediaBucket, path: string): Promise<void>
  getSignedUrl(bucket: MediaBucket, path: string, expiresIn?: number): Promise<string>
}

export interface UploadResult {
  storage: 'supabase'
  bucket: MediaBucket
  url: string // public URL (public bucket) or '' for private bucket
  path: string
}

function nowISO() {
  return new Date().toISOString()
}

function genId() {
  return `dd_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
}

// ─── Supabase implementation ─────────────────────────────────────────────────

class SupabaseStore implements DataStore {
  mode = 'supabase' as const
  private client: SupabaseClient

  constructor() {
    if (!isSupabaseConfigured()) {
      throw new Error(
        'Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the server environment.'
      )
    }
    this.client = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  }

  /** Direct client access (server-side only) — used for schema probes. */
  rawClient(): SupabaseClient {
    return this.client
  }

  async list<T>(collection: Collection): Promise<T[]> {
    const { data, error } = await this.client.from(collection).select('id,data,created_at,updated_at')
    if (error) throw new Error(`Supabase list ${collection}: ${error.message}`)
    return (data ?? []).map((row: { data: unknown; id: string; created_at: string; updated_at: string }) => ({
      ...(row.data as object),
      id: row.id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    })) as unknown as T[]
  }

  async get<T>(collection: Collection, id: string): Promise<T | null> {
    const { data, error } = await this.client.from(collection).select('id,data,created_at,updated_at').eq('id', id).maybeSingle()
    if (error) throw new Error(`Supabase get ${collection}: ${error.message}`)
    if (!data) return null
    return { ...(data.data as object), id: data.id, createdAt: data.created_at, updatedAt: data.updated_at } as unknown as T
  }

  async create<T>(
    collection: Collection,
    data: Omit<T, 'id' | 'createdAt' | 'updatedAt'> & Partial<BaseRecord>
  ): Promise<T> {
    const id = data.id ?? genId()
    const payload = { ...data, id } as Record<string, unknown>
    const { error } = await this.client.from(collection).insert({ id, data: payload, created_at: nowISO(), updated_at: nowISO() })
    if (error) throw new Error(`Supabase create ${collection}: ${error.message}`)
    return { ...(payload as object), id, createdAt: nowISO(), updatedAt: nowISO() } as unknown as T
  }

  async update<T>(collection: Collection, id: string, patch: Partial<T>): Promise<T | null> {
    const existing = await this.get<T>(collection, id)
    if (!existing) return null
    const merged = { ...(existing as object), ...(patch as object), id } as Record<string, unknown>
    const { error } = await this.client
      .from(collection)
      .update({ data: merged, updated_at: nowISO() })
      .eq('id', id)
    if (error) throw new Error(`Supabase update ${collection}: ${error.message}`)
    return merged as unknown as T
  }

  async remove(collection: Collection, id: string): Promise<boolean> {
    const { error, count } = await this.client.from(collection).delete({ count: 'exact' }).eq('id', id)
    if (error) throw new Error(`Supabase remove ${collection}: ${error.message}`)
    return (count ?? 0) > 0
  }

  async removeWhere(collection: Collection, predicate: (r: Record<string, unknown>) => boolean): Promise<number> {
    const rows = await this.list<Record<string, unknown>>(collection)
    const doomed = rows.filter(predicate)
    let n = 0
    for (const row of doomed) {
      if (await this.remove(collection, String(row.id))) n++
    }
    return n
  }

  async count(collection: Collection): Promise<number> {
    const { count, error } = await this.client.from(collection).select('id', { count: 'exact', head: true })
    if (error) throw new Error(`Supabase count ${collection}: ${error.message}`)
    return count ?? 0
  }

  async getSettings(): Promise<Record<string, unknown>> {
    const { data, error } = await this.client.from('site_settings').select('key,data')
    if (error) throw new Error(`Supabase settings: ${error.message}`)
    const out: Record<string, unknown> = {}
    for (const row of data ?? []) out[String(row.key)] = row.data
    return out
  }

  async getSetting<T>(key: string): Promise<T | null> {
    const { data, error } = await this.client.from('site_settings').select('data').eq('key', key).maybeSingle()
    if (error) throw new Error(`Supabase setting ${key}: ${error.message}`)
    return data ? (data.data as T) : null
  }

  async setSetting(key: string, value: unknown): Promise<void> {
    const { error } = await this.client
      .from('site_settings')
      .upsert({ key, data: value, updated_at: nowISO() }, { onConflict: 'key' })
    if (error) throw new Error(`Supabase setSetting ${key}: ${error.message}`)
  }

  async saveUpload(file: File, folder = 'uploads', bucket: MediaBucket = 'media'): Promise<UploadResult> {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const filePath = `${folder.replace(/[^a-zA-Z0-9._-]/g, '_')}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${safeName}`
    const buffer = Buffer.from(await file.arrayBuffer())
    const { error } = await this.client.storage.from(bucket).upload(filePath, buffer, {
      contentType: file.type || 'application/octet-stream',
      upsert: false,
    })
    if (error) throw new Error(`Supabase upload: ${error.message}`)
    if (bucket === 'media') {
      const { data } = this.client.storage.from(bucket).getPublicUrl(filePath)
      return { storage: 'supabase', bucket, url: data.publicUrl, path: filePath }
    }
    // Private bucket: no public URL — served via entitlement-checked signed URLs
    return { storage: 'supabase', bucket, url: '', path: filePath }
  }

  async deleteUpload(bucket: MediaBucket, filePath: string): Promise<void> {
    try {
      await this.client.storage.from(bucket).remove([filePath])
    } catch {
      // ignore
    }
  }

  async getSignedUrl(bucket: MediaBucket, path: string, expiresIn = 600): Promise<string> {
    const { data, error } = await this.client.storage.from(bucket).createSignedUrl(path, expiresIn)
    if (error || !data) throw new Error(`Supabase signed URL: ${error?.message ?? 'no data'}`)
    return data.signedUrl
  }
}

// ─── Singleton ───────────────────────────────────────────────────────────────

let storeInstance: DataStore | null = null

export function getStore(): DataStore {
  if (!storeInstance) {
    storeInstance = new SupabaseStore()
  }
  return storeInstance
}

// ─── Schema probe ────────────────────────────────────────────────────────────

let cachedSchemaReady: { value: boolean; at: number } | null = null
const SCHEMA_CACHE_MS = 15_000

export function invalidateSchemaCache() {
  cachedSchemaReady = null
}

/** True when the Supabase tables exist and are reachable via the REST API. */
export async function isSchemaReady(): Promise<boolean> {
  if (!isSupabaseConfigured()) return false
  if (cachedSchemaReady && Date.now() - cachedSchemaReady.at < SCHEMA_CACHE_MS) return cachedSchemaReady.value
  let ready = false
  try {
    // NOTE: a plain select is required — HEAD/count-only requests silently
    // swallow PostgREST's PGRST205 "table not found" error.
    const { error } = await getStore().rawClient().from('site_settings').select('key').limit(1)
    ready = !error
  } catch {
    ready = false
  }
  cachedSchemaReady = { value: ready, at: Date.now() }
  return ready
}
