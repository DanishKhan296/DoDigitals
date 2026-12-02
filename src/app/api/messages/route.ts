import { z } from 'zod'
import { handle, ok, parseBody, requireAdmin } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { Message } from '@/lib/types'

export const dynamic = 'force-dynamic'

const schema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  subject: z.string().trim().max(150).default(''),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(3000),
})

// Public: contact form submission
export async function POST(req: Request) {
  return handle(async () => {
    const body = await parseBody(req, schema)
    const message = await getStore().create<Message>('messages', {
      name: body.name,
      email: body.email,
      subject: body.subject || 'General enquiry',
      message: body.message,
      read: false,
      archived: false,
    })
    return ok({ success: true, id: message.id }, 201)
  })
}

// Admin: list messages
export async function GET() {
  return handle(async () => {
    await requireAdmin()
    const messages = await getStore().list<Message>('messages')
    messages.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    return ok({ messages })
  })
}
