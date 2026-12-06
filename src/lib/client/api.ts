// ─────────────────────────────────────────────────────────────────────────────
// Do Digitals — Typed client-side API. All calls go to relative /api routes.
// ─────────────────────────────────────────────────────────────────────────────

import type {
  AdminStats,
  AiInquiry,
  AiInquiryWithRefs,
  Category,
  CertificateApplication,
  CertificateApplicationWithRefs,
  ChatMessage,
  Course,
  CourseDetail,
  CourseWithCategory,
  Enrollment,
  Faq,
  HealthInfo,
  Lesson,
  LessonProgress,
  Media,
  MediaBucket,
  Message,
  Module,
  PaymentRequest,
  PortfolioCategory,
  PortfolioProject,
  SafeUser,
  Service,
  Software,
  SoftwareRequest,
  SoftwareRequestWithRefs,
  SoftwareWithCategory,
  Testimonial,
  Tool,
} from '@/lib/types'

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// Registered by the session store: invoked when the server rejects a
// previously-authenticated request (e.g. expired/invalid session cookie) so
// the UI can reset to a signed-out state instead of failing silently.
let unauthorizedHandler: (() => void) | null = null
export function setUnauthorizedHandler(fn: (() => void) | null) {
  unauthorizedHandler = fn
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(path, {
      credentials: 'same-origin',
      ...init,
      headers: {
        ...(init?.body && !(init.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers,
      },
    })
  } catch {
    throw new ApiError(0, 'Network error — please check your connection and try again.')
  }
  let data: unknown = null
  try {
    data = await res.json()
  } catch {
    // no body
  }
  if (!res.ok) {
    const isAuthEndpoint = path.startsWith('/api/auth/')
    if (res.status === 401 && !isAuthEndpoint) unauthorizedHandler?.()
    const message =
      (data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : null) ?? `Request failed (${res.status})`
    throw new ApiError(res.status, message)
  }
  return data as T
}

function json(method: string, body: unknown): RequestInit {
  return { method, body: JSON.stringify(body) }
}

// ─── Payload types ───────────────────────────────────────────────────────────

export type ServiceInput = Omit<Service, 'id' | 'createdAt' | 'updatedAt' | 'slug'> & { slug?: string }
export type CategoryInput = { name: string; description?: string; order?: number; kind?: 'course' | 'software' }
export type CourseInput = Omit<
  Partial<Course>,
  'contentFileUrl' | 'contentFileName' | 'contentFileSize' | 'contentLink'
> & {
  /** Passing null explicitly clears a previously stored value on the server. */
  contentFileUrl?: string | null
  contentFileName?: string | null
  contentFileSize?: number | null
  contentLink?: string | null
}
export type ModuleInput = { title: string; description?: string; order?: number }
export type LessonInput = {
  moduleId: string
  title: string
  contentType: 'video' | 'text'
  videoUrl?: string
  content?: string
  duration?: number
  freePreview?: boolean
  resourceName?: string
  resourceUrl?: string
  order?: number
}
export type SoftwareInput = Partial<Omit<Software, 'id' | 'createdAt' | 'updatedAt' | 'slug' | 'downloads'>> & { slug?: string }
export type ToolInput = Partial<Omit<Tool, 'id' | 'createdAt' | 'updatedAt'>> & {
  slug?: string
}


export type PortfolioCategoryInput = Omit<
  PortfolioCategory,
  'id' | 'createdAt' | 'updatedAt' | 'slug'
> & { slug?: string }

export type PortfolioProjectInput = Omit<
  PortfolioProject,
  'id' | 'createdAt' | 'updatedAt' | 'slug'
> & { slug?: string }

// ─── API ─────────────────────────────────────────────────────────────────────

export const api = {
  health: () => request<HealthInfo>('/api/health'),

  settings: {
    get: () => request<{ settings: Record<string, unknown> }>('/api/settings'),
    update: (items: { key: string; value: unknown }[]) =>
      request<{ settings: Record<string, unknown> }>('/api/settings', json('PUT', { items })),
  },

  media: {
    list: () => request<{ media: Media[] }>('/api/media'),
    upload: (file: File, folder = 'uploads', bucket: MediaBucket = 'media') => {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('folder', folder)
      fd.append('bucket', bucket)
      return request<{ media: Media }>('/api/media', { method: 'POST', body: fd })
    },
    remove: (id: string) => request<{ success: boolean }>(`/api/media/${id}`, { method: 'DELETE' }),
  },

  auth: {
    me: () => request<{ user: SafeUser | null }>('/api/auth/me'),
    login: (email: string, password: string) =>
      request<{ user: SafeUser }>('/api/auth/login', json('POST', { email, password })),
    register: (name: string, email: string, password: string) =>
      request<{ user: SafeUser }>('/api/auth/register', json('POST', { name, email, password })),
    logout: () => request<{ success: boolean }>('/api/auth/logout', { method: 'POST' }),
    updateProfile: (patch: { name?: string; bio?: string; avatar?: string; currentPassword?: string; newPassword?: string }) =>
      request<{ user: SafeUser }>('/api/auth/profile', json('PATCH', patch)),
  },

  services: {
    list: (all = false) => request<{ services: Service[] }>(`/api/services${all ? '?all=1' : ''}`),
    create: (input: ServiceInput) => request<{ service: Service }>('/api/services', json('POST', input)),
    update: (id: string, patch: Partial<ServiceInput>) =>
      request<{ service: Service }>(`/api/services/${id}`, json('PUT', patch)),
    remove: (id: string) => request<{ success: boolean }>(`/api/services/${id}`, { method: 'DELETE' }),
  },

  portfolio: {
    list: (all = false) =>
      request<{ projects: PortfolioProject[] }>(
        `/api/portfolio${all ? '?all=1' : ''}`
      ),
    create: (input: PortfolioProjectInput) =>
      request<{ project: PortfolioProject }>('/api/portfolio', json('POST', input)),
    update: (id: string, patch: Partial<PortfolioProjectInput>) =>
      request<{ project: PortfolioProject }>(`/api/portfolio/${id}`, json('PUT', patch)),
    remove: (id: string) =>
      request<{ success: boolean }>(`/api/portfolio/${id}`, { method: 'DELETE' }),
  },

  portfolioCategories: {
    list: (all = false) =>
      request<{ categories: PortfolioCategory[] }>(
        `/api/portfolio-categories${all ? '?all=1' : ''}`
      ),
    create: (input: PortfolioCategoryInput) =>
      request<{ category: PortfolioCategory }>('/api/portfolio-categories', json('POST', input)),
    update: (id: string, patch: Partial<PortfolioCategoryInput>) =>
      request<{ category: PortfolioCategory }>(`/api/portfolio-categories/${id}`, json('PUT', patch)),
    remove: (id: string) =>
      request<{ success: boolean }>(`/api/portfolio-categories/${id}`, { method: 'DELETE' }),
  },

  categories: {
    list: () => request<{ categories: Category[] }>('/api/categories'),
    create: (input: CategoryInput) => request<{ category: Category }>('/api/categories', json('POST', input)),
    update: (id: string, patch: Partial<CategoryInput>) =>
      request<{ category: Category }>(`/api/categories/${id}`, json('PUT', patch)),
    remove: (id: string) => request<{ success: boolean }>(`/api/categories/${id}`, { method: 'DELETE' }),
  },

  courses: {
    list: (opts?: { all?: boolean }) =>
      request<{ courses: CourseWithCategory[] }>(`/api/courses${opts?.all ? '?all=1' : ''}`),
    get: (idOrSlug: string) => request<CourseDetail>(`/api/courses/${idOrSlug}`),
    create: (input: CourseInput) => request<{ course: Course }>('/api/courses', json('POST', input)),
    update: (id: string, patch: CourseInput) => request<{ course: Course }>(`/api/courses/${id}`, json('PUT', patch)),
    remove: (id: string) => request<{ success: boolean }>(`/api/courses/${id}`, { method: 'DELETE' }),
    /** Entitlement-checked access to a PDF/video course's material. */
    contentUrl: async (courseId: string) => {
      const res = await request<{ kind: 'file' | 'link'; url: string; fileName?: string }>(
        `/api/courses/${encodeURIComponent(courseId)}/content`
      )
      return res
    },
    createModule: (courseId: string, input: ModuleInput) =>
      request<{ module: Module }>(`/api/courses/${courseId}/modules`, json('POST', input)),
    updateModule: (id: string, patch: Partial<ModuleInput>) =>
      request<{ module: Module }>(`/api/modules/${id}`, json('PUT', patch)),
    deleteModule: (id: string) => request<{ success: boolean }>(`/api/modules/${id}`, { method: 'DELETE' }),
    createLesson: (courseId: string, input: LessonInput) =>
      request<{ lesson: Lesson }>(`/api/courses/${courseId}/lessons`, json('POST', input)),
    updateLesson: (id: string, patch: Partial<LessonInput>) =>
      request<{ lesson: Lesson }>(`/api/lessons/${id}`, json('PUT', patch)),
    deleteLesson: (id: string) => request<{ success: boolean }>(`/api/lessons/${id}`, { method: 'DELETE' }),
  },

  lessons: {
    get: (id: string) => request<{ lesson: Lesson; courseTitle: string }>(`/api/lessons/${id}`),
  },

  software: {
    list: (opts?: { all?: boolean; q?: string; category?: string; type?: string; featured?: boolean }) => {
      const p = new URLSearchParams()
      if (opts?.all) p.set('all', '1')
      if (opts?.q) p.set('q', opts.q)
      if (opts?.category) p.set('category', opts.category)
      if (opts?.type) p.set('type', opts.type)
      if (opts?.featured) p.set('featured', '1')
      const qs = p.toString()
      return request<{ software: SoftwareWithCategory[]; categories: Category[] }>(
        `/api/software${qs ? `?${qs}` : ''}`
      )
    },
    get: (idOrSlug: string) =>
      request<{
        software: SoftwareWithCategory
        requestStatus?: 'none' | 'pending' | 'approved' | 'rejected'
        canDownload?: boolean
      }>(`/api/software/${encodeURIComponent(idOrSlug)}`),
    create: (input: SoftwareInput) => request<{ software: Software }>('/api/software', json('POST', input)),
    update: (id: string, patch: SoftwareInput) =>
      request<{ software: Software }>(`/api/software/${id}`, json('PUT', patch)),
    remove: (id: string) => request<{ success: boolean }>(`/api/software/${id}`, { method: 'DELETE' }),
  },
  tools: {
    list: (opts?: { all?: boolean; q?: string; category?: string }) => {
      const p = new URLSearchParams()
      if (opts?.all) p.set('all', '1')
      if (opts?.q) p.set('q', opts.q)
      if (opts?.category) p.set('category', opts.category)

      const qs = p.toString()
      return request<{ tools: Tool[] }>(
        `/api/tools${qs ? `?${qs}` : ''}`
      )
    },
    create: (input: ToolInput) =>
      request<{ tool: Tool }>('/api/tools', json('POST', input)),
    update: (id: string, patch: Partial<ToolInput>) =>
      request<{ tool: Tool }>(`/api/tools/${id}`, json('PUT', patch)),
    remove: (id: string) =>
      request<{ success: boolean }>(`/api/tools/${id}`, { method: 'DELETE' }),
  },
  softwareRequests: {
    list: (all = false) =>
      request<{ requests: SoftwareRequestWithRefs[] }>(
        `/api/software-requests${all ? '?all=1' : ''}`
      ),
    create: (data: { softwareId: string; method: string; reference?: string; note?: string; screenshot?: File }) => {
      const fd = new FormData()
      fd.append('softwareId', data.softwareId)
      fd.append('method', data.method)
      if (data.reference) fd.append('reference', data.reference)
      if (data.note) fd.append('note', data.note)
      if (data.screenshot) fd.append('screenshot', data.screenshot)
      return request<{ request: SoftwareRequest }>('/api/software-requests', { method: 'POST', body: fd })
    },
    review: (id: string, status: 'approved' | 'rejected', adminNote?: string) =>
      request<{ request: SoftwareRequest }>(`/api/software-requests/${id}`, json('PATCH', { status, adminNote })),
    cancel: (id: string) => request<{ success: boolean }>(`/api/software-requests/${id}`, json('PATCH', { cancel: true })),
    remove: (id: string) => request<{ success: boolean }>(`/api/software-requests/${id}`, { method: 'DELETE' }),
  },

  download: {
    file: async (softwareId: string) => {
      const res = await request<{ url: string; fileName?: string }>(
        `/api/download/${encodeURIComponent(softwareId)}`
      )
      return res.url
    },
    guide: async (softwareId: string) => {
      const res = await request<{ url: string; fileName?: string }>(
        `/api/download/${encodeURIComponent(softwareId)}?kind=guide`
      )
      return res.url
    },
  },

  enrollments: {
    list: () => request<{ enrollments: (Enrollment & { course?: Course | null; user?: { id: string; name: string; email: string } | null; completedLessons?: number; totalLessons?: number })[] }>('/api/enrollments'),
    enroll: (courseId: string) =>
      request<{ enrollment: Enrollment; alreadyEnrolled?: boolean }>('/api/enrollments', json('POST', { courseId })),
    remove: (id: string) => request<{ success: boolean }>(`/api/enrollments/${id}`, { method: 'DELETE' }),
  },

  progress: {
    list: (courseId?: string) =>
      request<{ progress: LessonProgress[] }>(`/api/progress${courseId ? `?courseId=${encodeURIComponent(courseId)}` : ''}`),
    set: (lessonId: string, completed: boolean) =>
      request<{ progress: LessonProgress }>('/api/progress', json('POST', { lessonId, completed })),
  },

  payments: {
    list: () =>
      request<{
        payments: (PaymentRequest & { course?: Course | null; user?: { id: string; name: string; email: string } | null })[]
      }>('/api/payments'),
    create: (data: { courseId: string; method: string; reference?: string; note?: string; screenshot?: File }) => {
      const fd = new FormData()
      fd.append('courseId', data.courseId)
      fd.append('method', data.method)
      if (data.reference) fd.append('reference', data.reference)
      if (data.note) fd.append('note', data.note)
      if (data.screenshot) fd.append('screenshot', data.screenshot)
      return request<{ payment: PaymentRequest }>('/api/payments', { method: 'POST', body: fd })
    },
    review: (id: string, status: 'approved' | 'rejected', adminNote?: string) =>
      request<{ payment: PaymentRequest }>(`/api/payments/${id}`, json('PATCH', { status, adminNote })),
  },

  messages: {
    send: (data: { name: string; email: string; subject?: string; message: string }) =>
      request<{ success: boolean; id: string }>('/api/messages', json('POST', data)),
    list: () => request<{ messages: Message[] }>('/api/messages'),
    update: (id: string, patch: { read?: boolean; archived?: boolean }) =>
      request<{ message: Message }>(`/api/messages/${id}`, json('PATCH', patch)),
    remove: (id: string) => request<{ success: boolean }>(`/api/messages/${id}`, { method: 'DELETE' }),
  },

  testimonials: {
    list: (all = false) => request<{ testimonials: Testimonial[] }>(`/api/testimonials${all ? '?all=1' : ''}`),
    create: (input: Partial<Omit<Testimonial, 'id' | 'createdAt' | 'updatedAt'>>) =>
      request<{ testimonial: Testimonial }>('/api/testimonials', json('POST', input)),
    update: (id: string, patch: Partial<Omit<Testimonial, 'id' | 'createdAt' | 'updatedAt'>>) =>
      request<{ testimonial: Testimonial }>(`/api/testimonials/${id}`, json('PUT', patch)),
    remove: (id: string) => request<{ success: boolean }>(`/api/testimonials/${id}`, { method: 'DELETE' }),
  },

  faqs: {
    list: (all = false) => request<{ faqs: Faq[] }>(`/api/faqs${all ? '?all=1' : ''}`),
    create: (input: Partial<Omit<Faq, 'id' | 'createdAt' | 'updatedAt'>>) =>
      request<{ faq: Faq }>('/api/faqs', json('POST', input)),
    update: (id: string, patch: Partial<Omit<Faq, 'id' | 'createdAt' | 'updatedAt'>>) =>
      request<{ faq: Faq }>(`/api/faqs/${id}`, json('PUT', patch)),
    remove: (id: string) => request<{ success: boolean }>(`/api/faqs/${id}`, { method: 'DELETE' }),
  },

  users: {
    list: () => request<{ users: SafeUser[] }>('/api/users'),
    update: (id: string, patch: { name?: string; role?: 'admin' | 'student'; active?: boolean }) =>
      request<{ user: SafeUser }>(`/api/users/${id}`, json('PATCH', patch)),
    remove: (id: string) => request<{ success: boolean }>(`/api/users/${id}`, { method: 'DELETE' }),
  },

  admin: {
    stats: () => request<AdminStats>('/api/admin/stats'),
    system: () =>
      request<{
        storage: string
        supabaseConfigured: boolean
        status: string
        schemaReady: boolean
        message: string
        lastError?: string
        projectRef: string
        poolerHost: string
        canAutoMigrate: boolean
      }>('/api/admin/system'),
    migrate: () =>
      request<{ success: boolean; message: string; status?: string; lastError?: string }>(
        '/api/admin/system',
        json('POST', {})
      ),
  },

  ai: {
    chat: (messages: ChatMessage[]) => request<{ reply: string; degraded?: boolean }>('/api/ai/chat', json('POST', { messages })),
  },

  aiInquiries: {
    submit: (data: {
      name: string
      email: string
      phone?: string
      company?: string
      service: string
      serviceLabel: string
      budget?: string
      message: string
    }) => request<{ success: boolean; id: string }>('/api/ai-inquiries', json('POST', data)),
    list: () => request<{ inquiries: AiInquiryWithRefs[] }>('/api/ai-inquiries'),
    update: (id: string, patch: { status?: AiInquiry['status']; adminNote?: string }) =>
      request<{ inquiry: AiInquiryWithRefs }>(`/api/ai-inquiries/${id}`, json('PATCH', patch)),
    remove: (id: string) => request<{ success: boolean }>(`/api/ai-inquiries/${id}`, { method: 'DELETE' }),
  },

  certificates: {
    apply: (courseId: string, note?: string) =>
      request<{ application: CertificateApplication }>('/api/certificates', json('POST', { courseId, note })),
    mine: () => request<{ applications: CertificateApplicationWithRefs[] }>('/api/certificates/mine'),
    list: () => request<{ applications: CertificateApplicationWithRefs[] }>('/api/certificates'),
    review: (id: string, status: 'approved' | 'rejected' | 'pending', adminNote?: string) =>
      request<{ application: CertificateApplication }>(`/api/certificates/${id}`, json('PATCH', { status, adminNote })),
    upload: (id: string, file: File) => {
      const fd = new FormData()
      fd.append('file', file)
      return request<{ application: CertificateApplication }>(`/api/certificates/${id}/file`, {
        method: 'POST',
        body: fd,
      })
    },
    /** Short-lived signed URL for the certificate file (owner or admin). */
    fileUrl: async (id: string) => {
      const res = await request<{ url: string; fileName?: string }>(`/api/certificates/${id}/file`)
      return res
    },
    remove: (id: string) => request<{ success: boolean }>(`/api/certificates/${id}`, { method: 'DELETE' }),
  },
}
