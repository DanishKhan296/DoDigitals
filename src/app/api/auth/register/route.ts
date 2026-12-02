import { z } from 'zod'
import { createToken, hashPassword, sessionCookieOptions, toSafeUser } from '@/lib/auth'
import { ApiError, handle, ok, parseBody } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { User } from '@/lib/types'

const schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
})

export async function POST(req: Request) {
  return handle(async () => {
    const body = await parseBody(req, schema)
    const store = getStore()
    const existing = await store.list<User>('users')
    if (existing.some((u) => u.email.toLowerCase() === body.email)) {
      throw new ApiError(409, 'An account with this email already exists. Please sign in instead.')
    }
    const user = await store.create<User>('users', {
      name: body.name,
      email: body.email,
      passwordHash: hashPassword(body.password),
      role: 'student',
      active: true,
    })
    const res = ok({ user: toSafeUser(user) }, 201)
    res.cookies.set('dd_session', createToken(user), sessionCookieOptions)
    return res
  })
}
