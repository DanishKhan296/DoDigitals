import { NextResponse } from 'next/server'
import { ensureDatabase } from '@/lib/bootstrap'
import { isSupabaseConfigured } from '@/lib/store'

export const dynamic = 'force-dynamic'

export async function GET() {
  const status = await ensureDatabase()
  return NextResponse.json({
    ok: status.schemaReady,
    storage: 'supabase',
    supabaseConfigured: isSupabaseConfigured(),
    schemaReady: status.schemaReady,
    dbStatus: status.status,
    dbMessage: status.message,
    aiConfigured: true,
    version: '2.0.0',
    time: new Date().toISOString(),
  })
}
