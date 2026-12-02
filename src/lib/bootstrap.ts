// ─────────────────────────────────────────────────────────────────────────────
// Do Digitals — Database bootstrap (Supabase only)
// 1. Probes whether the Supabase schema is applied.
// 2. If missing and a direct database password is configured, applies
//    supabase/schema.sql through the Supabase session pooler automatically.
// 3. Otherwise reports exactly what the operator must do (SQL Editor or set
//    SUPABASE_DB_PASSWORD) — never falls back to a different database.
// ─────────────────────────────────────────────────────────────────────────────

import fs from 'fs'
import path from 'path'
import { SUPABASE_URL, invalidateSchemaCache, isSchemaReady, isSupabaseConfigured } from './store'
import type { DbStatus } from './types'

export interface DbBootstrapStatus {
  status: DbStatus
  schemaReady: boolean
  message: string
  projectRef: string
  poolerHost: string
  canAutoMigrate: boolean
  lastError?: string
}

export function projectRef(): string {
  try {
    return new URL(SUPABASE_URL).hostname.split('.')[0]
  } catch {
    return ''
  }
}

// Region discovered for this project's session pooler (override via env).
export const POOLER_HOST =
  process.env.SUPABASE_DB_HOST || `aws-1-ap-northeast-1.pooler.supabase.com`
const POOLER_PORT = Number(process.env.SUPABASE_DB_PORT || 6543)

interface DbCredentials {
  host: string
  port: number
  user: string
  password: string
  database: string
}

/**
 * Resolves direct-connection credentials. Accepts SUPABASE_DB_PASSWORD, or a
 * real DATABASE_URL whose password is not the "[YOUR-DATABASE-PASSWORD]" placeholder.
 */
function dbCredentials(): DbCredentials | null {
  const ref = projectRef()
  if (!ref) return null

  let password = process.env.SUPABASE_DB_PASSWORD?.trim() || ''
  let user = process.env.SUPABASE_DB_USER?.trim() || `postgres.${ref}`

  const databaseUrl = process.env.DATABASE_URL?.trim() || ''
  if (!password && databaseUrl.startsWith('postgresql://')) {
    try {
      const u = new URL(databaseUrl)
      const pw = decodeURIComponent(u.password || '')
      if (pw && !/YOUR-DATABASE-PASSWORD/i.test(pw)) {
        password = pw
        if (u.username && u.username !== 'postgres') user = u.username
      }
    } catch {
      // ignore malformed URL
    }
  }

  if (!password) return null
  return {
    host: POOLER_HOST,
    port: POOLER_PORT,
    user,
    password,
    database: process.env.SUPABASE_DB_NAME?.trim() || 'postgres',
  }
}

export function canAutoMigrate(): boolean {
  return dbCredentials() !== null
}

/**
 * Applies supabase/schema.sql over the session pooler (server-side migration).
 */
export async function applySchemaViaPooler(): Promise<{ ok: boolean; message: string }> {
  const creds = dbCredentials()
  if (!creds) return { ok: false, message: 'No database password configured (set SUPABASE_DB_PASSWORD).' }

  const schemaPath = path.join(process.cwd(), 'supabase', 'schema.sql')
  if (!fs.existsSync(schemaPath)) return { ok: false, message: 'supabase/schema.sql not found.' }
  const sql = fs.readFileSync(schemaPath, 'utf8')

  const { Client } = await import('pg')
  const client = new Client({
    host: creds.host,
    port: creds.port,
    user: creds.user,
    password: creds.password,
    database: creds.database,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 15_000,
  })
  try {
    await client.connect()
    await client.query(sql)
    invalidateSchemaCache()
    return { ok: true, message: 'Schema applied successfully.' }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return { ok: false, message: `Migration failed: ${message}` }
  } finally {
    try {
      await client.end()
    } catch {
      // ignore
    }
  }
}

let statusCache: { value: DbBootstrapStatus; at: number } | null = null
const STATUS_CACHE_MS = 10_000

export function invalidateBootstrapCache() {
  statusCache = null
  invalidateSchemaCache()
}

/** Full database status with automatic migration attempt when possible. */
export async function ensureDatabase(options?: { retryMigration?: boolean }): Promise<DbBootstrapStatus> {
  if (!isSupabaseConfigured()) {
    return {
      status: 'missing-credentials',
      schemaReady: false,
      message: 'SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not configured on the server.',
      projectRef: projectRef(),
      poolerHost: POOLER_HOST,
      canAutoMigrate: false,
    }
  }

  const ref = projectRef()
  const creds = dbCredentials()

  if (statusCache && Date.now() - statusCache.at < STATUS_CACHE_MS && !options?.retryMigration) {
    const cached = statusCache.value
    // Retry migration transparently once credentials become available.
    if (cached.status === 'missing-credentials' && creds) statusCache = null
    else if (cached.schemaReady) return cached
    else if (!options?.retryMigration) return cached
  }

  const ready = await isSchemaReady()
  if (ready) {
    const value: DbBootstrapStatus = {
      status: 'ready',
      schemaReady: true,
      message: 'Supabase schema is applied and reachable.',
      projectRef: ref,
      poolerHost: POOLER_HOST,
      canAutoMigrate: true,
    }
    statusCache = { value, at: Date.now() }
    return value
  }

  // Schema missing — try automatic migration when a password is available.
  if (creds) {
    const result = await applySchemaViaPooler()
    if (result.ok) {
      const readyNow = await isSchemaReady()
      if (readyNow) {
        const value: DbBootstrapStatus = {
          status: 'ready',
          schemaReady: true,
          message: 'Supabase schema was applied automatically via the session pooler.',
          projectRef: ref,
          poolerHost: POOLER_HOST,
          canAutoMigrate: true,
        }
        statusCache = { value, at: Date.now() }
        return value
      }
    }
    const value: DbBootstrapStatus = {
      status: 'error',
      schemaReady: false,
      message: 'Schema is missing and automatic migration failed. Apply supabase/schema.sql in the Supabase SQL Editor.',
      projectRef: ref,
      poolerHost: POOLER_HOST,
      canAutoMigrate: true,
      lastError: result.message,
    }
    statusCache = { value, at: Date.now() }
    return value
  }

  const value: DbBootstrapStatus = {
    status: 'missing-credentials',
    schemaReady: false,
    message:
      'The Supabase project is reachable, but its schema has not been applied yet and no database password is configured for automatic migration.',
    projectRef: ref,
    poolerHost: POOLER_HOST,
    canAutoMigrate: false,
  }
  statusCache = { value, at: Date.now() }
  return value
}
