import { ApiError, handle, ok, requireUser } from '@/lib/api-utils'
import { getStore } from '@/lib/store'
import type { Course, Enrollment, Media, PaymentRequest, User } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET() {
  return handle(async () => {
    const user = await requireUser()
    const store = getStore()
    const [payments, courses, users] = await Promise.all([
      store.list<PaymentRequest>('payments'),
      store.list<Course>('courses'),
      store.list<User>('users'),
    ])

    if (user.role === 'admin') {
      const all = payments
        .map((p) => ({
          ...p,
          course: courses.find((c) => c.id === p.courseId) ?? null,
          user: users.find((u) => u.id === p.userId)
            ? {
                id: users.find((u) => u.id === p.userId)!.id,
                name: users.find((u) => u.id === p.userId)!.name,
                email: users.find((u) => u.id === p.userId)!.email,
              }
            : null,
        }))
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      return ok({ payments: all, scope: 'admin' })
    }

    const mine = payments
      .filter((p) => p.userId === user.id)
      .map((p) => ({ ...p, course: courses.find((c) => c.id === p.courseId) ?? null }))
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    return ok({ payments: mine, scope: 'self' })
  })
}

// Student: submit a payment request (multipart: fields + optional screenshot)
export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireUser()
    const formData = await req.formData()
    const courseId = String(formData.get('courseId') ?? '')
    const method = String(formData.get('method') ?? '').trim()
    const reference = String(formData.get('reference') ?? '').trim().slice(0, 120)
    const note = String(formData.get('note') ?? '').trim().slice(0, 500)
    const screenshot = formData.get('screenshot')

    if (!courseId) throw new ApiError(400, 'Course is required.')
    if (!method) throw new ApiError(400, 'Payment method is required.')
    if (!(screenshot instanceof File) || screenshot.size === 0) {
      throw new ApiError(400, 'A receipt screenshot is required so we can verify your payment.')
    }
    if (screenshot.size > 5 * 1024 * 1024) {
      throw new ApiError(400, 'Screenshot must be smaller than 5 MB.')
    }
    if (!screenshot.type.startsWith('image/')) {
      throw new ApiError(400, 'Screenshot must be an image file.')
    }

    const store = getStore()
    const course = await store.get<Course>('courses', courseId)
    if (!course || !course.published) throw new ApiError(404, 'Course not found.')
    if (course.type !== 'paid') throw new ApiError(400, 'This course is free — enroll directly instead.')

    const [enrollments, payments] = await Promise.all([
      store.list<Enrollment>('enrollments'),
      store.list<PaymentRequest>('payments'),
    ])
    if (enrollments.some((e) => e.userId === user.id && e.courseId === course.id && e.status === 'active')) {
      throw new ApiError(400, 'You already have access to this course.')
    }
    if (payments.some((p) => p.userId === user.id && p.courseId === course.id && p.status === 'pending')) {
      throw new ApiError(400, 'You already have a pending payment request for this course. Please wait for review.')
    }

    const saved = await store.saveUpload(screenshot, 'payments', 'media')
    const media = await store.create<Media>('media', {
      name: screenshot.name.slice(0, 120),
      mimeType: screenshot.type,
      size: screenshot.size,
      storage: saved.storage,
      bucket: saved.bucket,
      url: saved.url,
      path: saved.path,
      folder: 'payments',
      uploadedBy: user.id,
    })

    const payment = await store.create<PaymentRequest>('payments', {
      userId: user.id,
      courseId: course.id,
      amount: course.price,
      currency: course.currency || 'USD',
      method,
      reference: reference || undefined,
      screenshotUrl: media.url,
      note: note || undefined,
      status: 'pending',
    })
    return ok({ payment }, 201)
  })
}
