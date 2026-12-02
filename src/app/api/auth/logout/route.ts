import { handle, ok } from '@/lib/api-utils'

export async function POST() {
  return handle(async () => {
    const res = ok({ success: true })
    res.cookies.set('dd_session', '', { httpOnly: true, path: '/', maxAge: 0 })
    return res
  })
}
