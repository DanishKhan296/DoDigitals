import { NextResponse } from 'next/server'
import { getStore } from '@/lib/store'
import type { Media } from '@/lib/types'

export const dynamic = 'force-dynamic'

// Legacy file path compatibility: resolves `/api/files/<name>` against the
// media library and redirects to the file's Supabase Storage URL. Public
// bucket files redirect to their public URL; private files are rejected here
// and must be accessed through the entitlement-checked download endpoint.
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params
  try {
    const media = await getStore().list<Media>('media')
    const record = media.find((m) => m.path === name || m.path?.endsWith(`/${name}`))
    if (!record) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 })
    }
    if (record.bucket === 'software-files') {
      return NextResponse.json(
        { error: 'This file is private. Access it from your dashboard downloads.' },
        { status: 403 }
      )
    }
    if (record.url) {
      return NextResponse.redirect(record.url, 302)
    }
    return NextResponse.json({ error: 'File not found' }, { status: 404 })
  } catch {
    return NextResponse.json({ error: 'File lookup failed' }, { status: 500 })
  }
}
