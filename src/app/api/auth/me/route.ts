import { getSessionUser, toSafeUser } from '@/lib/auth'
import { handle, ok } from '@/lib/api-utils'

export const dynamic = 'force-dynamic'

export async function GET() {
  return handle(async () => {
    const user = await getSessionUser()
    return ok({ user: user ? toSafeUser(user) : null })
  })
}
