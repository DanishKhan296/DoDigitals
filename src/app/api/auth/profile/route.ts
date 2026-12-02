import { z } from 'zod'
import { hashPassword, toSafeUser, verifyPassword } from '@/lib/auth'
import { ApiError, handle, ok, parseBody, requireUser } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { User } from '@/lib/types'

const schema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  bio: z.string().trim().max(500).optional(),
  avatar: z.string().trim().max(500).optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').optional(),
}).refine((d) => (d.newPassword ? Boolean(d.currentPassword) : true), {
  message: 'Current password is required to set a new password',
  path: ['currentPassword'],
})

export async function PATCH(req: Request) {
  return handle(async () => {
    const user = await requireUser()
    const body = await parseBody(req, schema)
    const store = getStore()
    const patch: Partial<User> = {}
    if (body.name !== undefined) patch.name = body.name
    if (body.bio !== undefined) patch.bio = body.bio
    if (body.avatar !== undefined) patch.avatar = body.avatar
    if (body.newPassword) {
      const full = await store.get<User>('users', user.id)
      if (!full || !verifyPassword(body.currentPassword ?? '', full.passwordHash)) {
        throw new ApiError(400, 'Current password is incorrect.')
      }
      patch.passwordHash = hashPassword(body.newPassword)
    }
    const updated = await store.update<User>('users', user.id, patch)
    return ok({ user: toSafeUser(updated!) })
  })
}
