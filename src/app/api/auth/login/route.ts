import { z } from 'zod'
import { createToken, sessionCookieOptions, toSafeUser, verifyPassword } from '@/lib/auth'
import { ApiError, handle, ok, parseBody } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { User } from '@/lib/types'

const schema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

export async function POST(req: Request) {
  return handle(async () => {
    const body = await parseBody(req, schema)
    const store = getStore()
    const users = await store.list<User>('users')
    const user = users.find((u) => u.email.toLowerCase() === body.email)
    if (!user || !verifyPassword(body.password, user.passwordHash)) {
      throw new ApiError(401, 'Incorrect email or password.')
    }
    if (!user.active) throw new ApiError(403, 'This account has been deactivated. Contact support.')
    await store.update<User>('users', user.id, { lastLoginAt: new Date().toISOString() })
    const res = ok({ user: toSafeUser(user) })
    res.cookies.set('dd_session', createToken(user), sessionCookieOptions)
    return res
  })
}
