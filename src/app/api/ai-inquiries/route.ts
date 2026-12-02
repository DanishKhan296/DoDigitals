// ─────────────────────────────────────────────────────────────────────────────
// AI Automation inquiries
// POST /api/ai-inquiries  — public: submit an automation inquiry
// GET  /api/ai-inquiries  — admin: list every inquiry (newest first)
//
// Submissions are validated, lightly rate-limited per IP, and stored in the
// `ai_inquiries` collection for the admin dashboard (Admin → AI Inquiries).
// ─────────────────────────────────────────────────────────────────────────────

import { z } from 'zod'
import { ApiError, handle, ok, parseBody, requireAdmin } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { AiInquiry } from '@/lib/types'

export const dynamic = 'force-dynamic'

const inquirySchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(80),
  email: z.string().trim().email('A valid email is required').max(160),
  phone: z.string().trim().max(40).optional(),
  company: z.string().trim().max(120).optional(),
  service: z.string().trim().min(1, 'Please choose a service').max(60),
  serviceLabel: z.string().trim().min(1).max(120),
  budget: z.string().trim().max(60).optional(),
  message: z
    .string()
    .trim()
    .min(10, 'Please describe your project in at least 10 characters')
    .max(4000),
})

// Tiny in-memory throttle: max 5 submissions per IP per 10 minutes.
const hits = new Map<string, number[]>()
const WINDOW_MS = 10 * 60 * 1000
const MAX_PER_WINDOW = 5

function rateLimited(ip: string): boolean {
  const now = Date.now()
  const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS)
  if (list.length >= MAX_PER_WINDOW) {
    hits.set(ip, list)
    return true
  }
  list.push(now)
  hits.set(ip, list)
  return false
}

function clientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for')
  return fwd ? fwd.split(',')[0].trim() : 'unknown'
}

export async function POST(req: Request) {
  return handle(async () => {
    if (rateLimited(clientIp(req))) {
      throw new ApiError(429, 'Too many inquiries submitted. Please try again later.')
    }
    const body = await parseBody(req, inquirySchema)
    const store = getStore()
    const inquiry = await store.create<AiInquiry>('ai_inquiries', {
      ...body,
      status: 'new' as const,
    })
    return ok({ success: true, id: inquiry.id }, 201)
  })
}

export async function GET() {
  return handle(async () => {
    await requireAdmin()
    const inquiries = await getStore().list<AiInquiry>('ai_inquiries')
    inquiries.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    return ok({ inquiries })
  })
}
