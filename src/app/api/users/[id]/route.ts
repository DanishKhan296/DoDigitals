import { z } from 'zod'
import { ApiError, handle, ok, parseBody, requireAdmin } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { User } from '@/lib/types'

const schema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  role: z.enum(['admin', 'student']).optional(),
  active: z.boolean().optional(),
})

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const admin = await requireAdmin()
    const { id } = await params
    const body = await parseBody(req, schema)
    const store = getStore()
    if (id === admin.id && (body.active === false || (body.role && body.role !== 'admin'))) {
      throw new ApiError(400, 'You cannot demote or deactivate your own admin account.')
    }
    const updated = await store.update<User>('users', id, body)
    if (!updated) throw new ApiError(404, 'User not found.')
    const { passwordHash: _ph, ...safe } = updated
    return ok({ user: safe })
  })
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const admin = await requireAdmin()
    const { id } = await params
    if (id === admin.id) throw new ApiError(400, 'You cannot delete your own account.')
    const store = getStore()
    await store.removeWhere('enrollments', (r) => r.userId === id)
    await store.removeWhere('progress', (r) => r.userId === id)
    const success = await store.remove('users', id)
    if (!success) throw new ApiError(404, 'User not found.')
    return ok({ success: true })
  })
}
