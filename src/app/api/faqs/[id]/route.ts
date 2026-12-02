import { z } from 'zod'
import { ApiError, handle, ok, parseBody, requireAdmin } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { Faq } from '@/lib/types'

const schema = z.object({
  question: z.string().trim().min(5).max(300).optional(),
  answer: z.string().trim().min(5).max(2000).optional(),
  order: z.number().int().min(0).optional(),
  visible: z.boolean().optional(),
})

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id } = await params
    const body = await parseBody(req, schema)
    const updated = await getStore().update<Faq>('faqs', id, body)
    if (!updated) throw new ApiError(404, 'FAQ not found.')
    return ok({ faq: updated })
  })
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id } = await params
    const success = await getStore().remove('faqs', id)
    if (!success) throw new ApiError(404, 'FAQ not found.')
    return ok({ success: true })
  })
}
