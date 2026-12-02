// ─────────────────────────────────────────────────────────────────────────────
// Software Store — purchase/access requests
// GET  /api/software-requests           own requests (?all=1 admin: all)
// POST /api/software-requests           create a purchase request for paid software
//                                       (multipart form: softwareId, method,
//                                        reference?, note?, screenshot?)
// ─────────────────────────────────────────────────────────────────────────────

import { ApiError, handle, ok, requireUser } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { Media, Software, SoftwareRequest, SoftwareRequestWithRefs, User } from '@/lib/types'

export const dynamic = 'force-dynamic'

const MAX_SCREENSHOT_MB = 5

export async function GET(req: Request) {
  return handle(async () => {
    const user = await requireUser()
    const url = new URL(req.url)
    const all = url.searchParams.get('all') === '1' && user.role === 'admin'

    const store = getStore()
    const [requests, software, users] = await Promise.all([
      store.list<SoftwareRequest>('software_requests'),
      store.list<Software>('software'),
      store.list<User>('users'),
    ])

    const rows = requests
      .filter((r) => (all ? true : r.userId === user.id))
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      .map((r) => {
        const sw = software.find((s) => s.id === r.softwareId)
        const u = users.find((x) => x.id === r.userId)
        const refs: SoftwareRequestWithRefs = {
          ...r,
          user: u ? { id: u.id, name: u.name, email: u.email } : null,
          software: sw
            ? {
                id: sw.id,
                name: sw.name,
                slug: sw.slug,
                icon: sw.icon,
                image: sw.image,
                type: sw.type,
                price: sw.price,
                currency: sw.currency,
              }
            : null,
        }
        return refs
      })

    return ok({ requests: rows })
  })
}

export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireUser()

    let softwareId = ''
    let method = ''
    let reference: string | undefined
    let note: string | undefined
    let screenshotUrl: string | undefined

    const contentType = req.headers.get('content-type') || ''
    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData()
      softwareId = String(formData.get('softwareId') ?? '')
      method = String(formData.get('method') ?? '')
      reference = (formData.get('reference') as string) || undefined
      note = (formData.get('note') as string) || undefined

      const screenshot = formData.get('screenshot')
      if (screenshot instanceof File && screenshot.size > 0) {
        if (!screenshot.type.startsWith('image/')) {
          throw new ApiError(400, 'The receipt must be an image file.')
        }
        if (screenshot.size > MAX_SCREENSHOT_MB * 1024 * 1024) {
          throw new ApiError(400, `The receipt must be ${MAX_SCREENSHOT_MB}MB or smaller.`)
        }
        const saved = await getStore().saveUpload(screenshot, 'receipts', 'media')
        screenshotUrl = saved.url
        await getStore()
          .create<Media>('media', {
            name: screenshot.name.slice(0, 120) || 'receipt',
            mimeType: screenshot.type || 'application/octet-stream',
            size: screenshot.size,
            storage: saved.storage,
            bucket: saved.bucket,
            url: saved.url,
            path: saved.path,
            folder: 'receipts',
            uploadedBy: user.id,
          })
          .catch(() => null)
      }
    } else {
      const body = (await req.json().catch(() => null)) as Record<string, unknown> | null
      if (!body) throw new ApiError(400, 'Invalid request body.')
      softwareId = String(body.softwareId ?? '')
      method = String(body.method ?? '')
      reference = typeof body.reference === 'string' ? body.reference : undefined
      note = typeof body.note === 'string' ? body.note : undefined
    }

    if (!softwareId) throw new ApiError(400, 'softwareId: Software is required')
    if (!method) throw new ApiError(400, 'method: Payment method is required')

    const store = getStore()
    const software = await store.get<Software>('software', softwareId)
    if (!software || !software.published) throw new ApiError(404, 'Software not found.')
    if (software.type !== 'paid') {
      throw new ApiError(400, 'This software is free — no purchase request is needed.')
    }

    const existing = await store.list<SoftwareRequest>('software_requests')
    const mine = existing.filter((r) => r.userId === user.id && r.softwareId === software.id)
    if (mine.some((r) => r.status === 'pending')) {
      throw new ApiError(409, 'You already have a pending request for this software.')
    }
    if (mine.some((r) => r.status === 'approved')) {
      throw new ApiError(409, 'You already have access to this software.')
    }

    const created = await store.create<SoftwareRequest>('software_requests', {
      userId: user.id,
      softwareId: software.id,
      amount: software.price,
      currency: software.currency || 'USD',
      method,
      reference,
      note,
      screenshotUrl,
      status: 'pending',
    })

    return ok({ request: created }, 201)
  })
}
