import { z } from 'zod'
import { ApiError, handle, ok, parseBody, requireAdmin } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { Enrollment, PaymentRequest } from '@/lib/types'

const schema = z.object({
  status: z.enum(['pending', 'approved', 'rejected']),
  adminNote: z.string().trim().max(500).optional(),
})

// Admin: approve or reject a payment. Approval unlocks the course by creating
// an active enrollment for the student.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id } = await params
    const body = await parseBody(req, schema)
    const store = getStore()
    const payment = await store.get<PaymentRequest>('payments', id)
    if (!payment) throw new ApiError(404, 'Payment request not found.')
    if (payment.status !== 'pending' && body.status === payment.status) {
      throw new ApiError(400, `This payment has already been ${body.status}.`)
    }

    const updated = await store.update<PaymentRequest>('payments', id, {
      status: body.status,
      adminNote: body.adminNote !== undefined ? body.adminNote ?? undefined : undefined,
      reviewedAt: new Date().toISOString(),
    })

    if (body.status === 'approved') {
      const enrollments = await store.list<Enrollment>('enrollments')
      const existing = enrollments.find((e) => e.userId === payment.userId && e.courseId === payment.courseId)
      if (existing) {
        await store.update<Enrollment>('enrollments', existing.id, {
          status: 'active',
          source: 'payment',
          paymentId: payment.id,
        })
      } else {
        await store.create<Enrollment>('enrollments', {
          userId: payment.userId,
          courseId: payment.courseId,
          status: 'active',
          source: 'payment',
          paymentId: payment.id,
        })
      }
    }

    return ok({ payment: updated })
  })
}
