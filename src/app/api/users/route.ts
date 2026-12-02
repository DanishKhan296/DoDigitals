import { z } from 'zod'
import { handle, ok, parseBody, requireAdmin } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { User } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET() {
  return handle(async () => {
    await requireAdmin()
    const users = await getStore().list<User>('users')
    users.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    return ok({
      users: users.map((u) => {
        const { passwordHash: _ph, ...safe } = u
        return safe
      }),
    })
  })
}
