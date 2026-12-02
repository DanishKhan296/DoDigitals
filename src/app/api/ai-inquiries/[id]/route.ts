// ─────────────────────────────────────────────────────────────────────────────
// AI Automation inquiry review (admin only)
// PATCH  /api/ai-inquiries/:id — update status and/or admin note
// DELETE /api/ai-inquiries/:id — remove an inquiry
// ─────────────────────────────────────────────────────────────────────────────

import { z } from 'zod'
import { NextResponse } from 'next/server'
import { ApiError, handle, ok, parseBody, requireAdmin } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { AiInquiry, AiInquiryStatus, User } from '@/lib/types'

export const dynamic = 'force-dynamic'

const patchSchema = z.object({
  status: z.enum(['new', 'in_review', 'contacted', 'closed']).optional(),
  adminNote: z.string().trim().max(2000).optional(),
})

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const admin = await requireAdmin()
    const { id } = await params
    const body = await parseBody(req, patchSchema)
    if (!body.status && body.adminNote === undefined) {
      throw new ApiError(400, 'Nothing to update — provide a status or an admin note.')
    }
    const store = getStore()
    const existing = await store.get<AiInquiry>('ai_inquiries', id)
    if (!existing) throw new ApiError(404, 'Inquiry not found.')

    const patch: Partial<AiInquiry> = {}
    if (body.status && body.status !== existing.status) {
      patch.status = body.status as AiInquiryStatus
      patch.reviewedAt = new Date().toISOString()
      patch.reviewedBy = admin.id
    }
    if (body.adminNote !== undefined) patch.adminNote = body.adminNote

    const updated = await store.update<AiInquiry>('ai_inquiries', id, patch)
    const reviewer = await store.get<User>('users', admin.id)
    return ok({
      inquiry: { ...updated, reviewedByName: reviewer?.name ?? admin.name },
    })
  })
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id } = await params
    const removed = await getStore().remove('ai_inquiries', id)
    if (!removed) throw new ApiError(404, 'Inquiry not found.')
    return NextResponse.json({ success: true })
  })
}
