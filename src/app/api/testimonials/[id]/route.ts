import { z } from 'zod'
import { ApiError, handle, ok, parseBody, requireAdmin } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { Testimonial } from '@/lib/types'

const schema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  role: z.string().trim().max(80).optional(),
  company: z.string().trim().max(80).optional(),
  avatar: z.string().trim().max(600).optional(),
  quote: z.string().trim().min(10).max(1000).optional(),
  rating: z.number().int().min(1).max(5).optional(),
  order: z.number().int().min(0).optional(),
  visible: z.boolean().optional(),
})

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id } = await params
    const body = await parseBody(req, schema)
    const updated = await getStore().update<Testimonial>('testimonials', id, {
      ...body,
      avatar: body.avatar !== undefined ? body.avatar ?? undefined : undefined,
      company: body.company !== undefined ? body.company ?? undefined : undefined,
    })
    if (!updated) throw new ApiError(404, 'Testimonial not found.')
    return ok({ testimonial: updated })
  })
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id } = await params
    const success = await getStore().remove('testimonials', id)
    if (!success) throw new ApiError(404, 'Testimonial not found.')
    return ok({ success: true })
  })
}
