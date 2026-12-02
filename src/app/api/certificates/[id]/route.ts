// ─────────────────────────────────────────────────────────────────────────────
// Certificate application review (admin only)
// PATCH  /api/certificates/:id — approve / reject with an optional note.
//        Approving issues a certificate serial (visible to the student).
// DELETE /api/certificates/:id — remove an application and its uploaded file.
// ─────────────────────────────────────────────────────────────────────────────

import { z } from 'zod'
import { NextResponse } from 'next/server'
import { ApiError, handle, ok, parseBody, requireAdmin } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { CertificateApplication } from '@/lib/types'

export const dynamic = 'force-dynamic'

const patchSchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected']).optional(),
  adminNote: z.string().trim().max(2000).optional(),
})

function serial(): string {
  const year = new Date().getFullYear()
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase()
  return `DD-CERT-${year}-${rand}`
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const admin = await requireAdmin()
    const { id } = await params
    const body = await parseBody(req, patchSchema)
    if (!body.status && body.adminNote === undefined) {
      throw new ApiError(400, 'Nothing to update — provide a status or an admin note.')
    }
    const store = getStore()
    const existing = await store.get<CertificateApplication>('certificate_applications', id)
    if (!existing) throw new ApiError(404, 'Certificate application not found.')

    const patch: Partial<CertificateApplication> = {}
    if (body.status && body.status !== existing.status) {
      patch.status = body.status
      patch.reviewedAt = new Date().toISOString()
      patch.reviewedBy = admin.id
      if (body.status === 'approved' && !existing.serial) {
        patch.serial = serial()
        patch.issuedAt = patch.reviewedAt
      }
    }
    if (body.adminNote !== undefined) patch.adminNote = body.adminNote

    const updated = await store.update<CertificateApplication>('certificate_applications', id, patch)
    return ok({ application: updated })
  })
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id } = await params
    const store = getStore()
    const existing = await store.get<CertificateApplication>('certificate_applications', id)
    if (!existing) throw new ApiError(404, 'Certificate application not found.')
    // Best-effort removal of an uploaded certificate file from the private bucket.
    if (existing.certificateUrl && !/^https?:\/\//i.test(existing.certificateUrl)) {
      await store.deleteUpload('certificates', existing.certificateUrl).catch(() => null)
    }
    const removed = await store.remove('certificate_applications', id)
    if (!removed) throw new ApiError(404, 'Certificate application not found.')
    return NextResponse.json({ success: true })
  })
}
