// ─────────────────────────────────────────────────────────────────────────────
// Admin — Supabase system status & migration
// GET  /api/admin/system   database diagnostics
// POST /api/admin/system   force migration attempt (apply schema via pooler)
// ─────────────────────────────────────────────────────────────────────────────

import { handle, ok, requireAdmin } from '@/lib/api-utils'
import { applySchemaViaPooler, canAutoMigrate, ensureDatabase, invalidateBootstrapCache, projectRef, POOLER_HOST } from '@/lib/bootstrap'
import { isSupabaseConfigured, storageMode } from '@/lib/store'

export const dynamic = 'force-dynamic'

export async function GET() {
  return handle(async () => {
    await requireAdmin()
    invalidateBootstrapCache()
    const status = await ensureDatabase()
    return ok({
      storage: storageMode(),
      supabaseConfigured: isSupabaseConfigured(),
      status: status.status,
      schemaReady: status.schemaReady,
      message: status.message,
      lastError: status.lastError,
      projectRef: projectRef(),
      poolerHost: POOLER_HOST,
      canAutoMigrate: canAutoMigrate(),
    })
  })
}

export async function POST() {
  return handle(async () => {
    await requireAdmin()
    invalidateBootstrapCache()

    if (!canAutoMigrate()) {
      const status = await ensureDatabase()
      return ok({
        success: status.schemaReady,
        message: status.schemaReady
          ? 'Schema is already applied.'
          : 'No database password is configured. Set SUPABASE_DB_PASSWORD in the server environment, or run supabase/schema.sql in the Supabase SQL Editor.',
        status: status.status,
      })
    }

    const result = await applySchemaViaPooler()
    const status = await ensureDatabase({ retryMigration: true })
    return ok({
      success: status.schemaReady,
      message: result.ok ? 'Schema applied and verified.' : result.message,
      status: status.status,
      lastError: result.ok ? undefined : result.message,
    })
  })
}
