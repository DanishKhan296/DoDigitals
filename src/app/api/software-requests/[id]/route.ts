// ─────────────────────────────────────────────────────────────────────────────
// Software Store — review a request (admin approve/reject) or cancel own pending
// PATCH /api/software-requests/:id
// ─────────────────────────────────────────────────────────────────────────────

import { z } from 'zod'
import { ApiError, handle, ok, parseBody, requireAdmin, requireUser } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { SoftwareRequest } from '@/lib/types'

export const dynamic = 'force-dynamic'

const reviewSchema = z.object({
  status: z.enum(['approved', 'rejected']).optional(),
  adminNote: z.string().max(1000).optional(),
  cancel: z.boolean().optional(),
})

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params
    const body = await parseBody(req, reviewSchema)
    const store = getStore()

    const existing = await store.get<SoftwareRequest>('software_requests', id)
    if (!existing) throw new ApiError(404, 'Request not found.')

    // Students may cancel their own pending request; admins review everything.
    if (body.cancel) {
      const user = await requireUser()
      if (existing.userId !== user.id && user.role !== 'admin') {
        throw new ApiError(403, 'You can only cancel your own requests.')
      }
      if (existing.status !== 'pending') {
        throw new ApiError(400, 'Only pending requests can be cancelled.')
      }
      const removed = await store.remove('software_requests', id)
      return ok({ success: removed, cancelled: true })
    }

    const admin = await requireAdmin()
    if (!body.status) throw new ApiError(400, 'A review status (approved/rejected) is required.')

    const updated = await store.update<SoftwareRequest>('software_requests', id, {
      status: body.status,
      adminNote: body.adminNote ?? existing.adminNote,
      reviewedAt: new Date().toISOString(),
      reviewedBy: admin.id,
    })
    return ok({ request: updated })
  })
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id } = await params
    const store = getStore()
    const removed = await store.remove('software_requests', id)
    if (!removed) throw new ApiError(404, 'Request not found.')
    return ok({ success: true })
  })
}
