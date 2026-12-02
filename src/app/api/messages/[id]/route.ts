import { z } from 'zod'
import { ApiError, handle, ok, parseBody, requireAdmin } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { Message } from '@/lib/types'

const schema = z.object({
  read: z.boolean().optional(),
  archived: z.boolean().optional(),
})

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id } = await params
    const body = await parseBody(req, schema)
    const updated = await getStore().update<Message>('messages', id, body)
    if (!updated) throw new ApiError(404, 'Message not found.')
    return ok({ message: updated })
  })
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireAdmin()
    const { id } = await params
    const success = await getStore().remove('messages', id)
    if (!success) throw new ApiError(404, 'Message not found.')
    return ok({ success: true })
  })
}
