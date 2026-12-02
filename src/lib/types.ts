// ─────────────────────────────────────────────────────────────────────────────
// Do Digitals — Domain Types (single source of truth, shared client + server)
// ─────────────────────────────────────────────────────────────────────────────

export type Role = 'admin' | 'student'

export interface User {
  id: string
  email: string
  name: string
  passwordHash: string
  role: Role
  avatar?: string
  bio?: string
  active: boolean
  createdAt: string
  updatedAt: string
  lastLoginAt?: string
}

export type SafeUser = Omit<User, 'passwordHash'>

export type StorageKind = 'supabase'
export type MediaBucket = 'media' | 'software-files' | 'certificates' | 'course-files'

export interface Media {
  id: string
  name: string
  mimeType: string
  size: number
  storage: StorageKind
  bucket: MediaBucket
  url: string
  path: string
  folder: string
  uploadedBy?: string
  createdAt: string
  updatedAt: string
}

export interface Service {
  id: string
  title: string
  slug: string
  shortDescription: string
  description: string
  icon: string
  image?: string
  features: string[]
  order: number
  visible: boolean
  featured: boolean
  createdAt: string
  updatedAt: string
}

export type CategoryKind = 'course' | 'software'

export interface Category {
  id: string
  name: string
  slug: string
  description?: string
  kind?: CategoryKind
  order: number
  createdAt: string
  updatedAt: string
}

export type CourseType = 'free' | 'paid'
export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'All Levels'
/**
 * How the course material is delivered:
 *  - standard: modules + lessons built in the editor (legacy/default)
 *  - pdf:      a single downloadable PDF document
 *  - video:    an uploaded video file or an external video link
 * `undefined`/`standard` keeps every existing course behaving exactly as before.
 */
export type CourseContentType = 'standard' | 'pdf' | 'video'

export interface Course {
  id: string
  title: string
  slug: string
  categoryId?: string
  level: CourseLevel
  type: CourseType
  price: number
  comparePrice?: number
  currency: string
  thumbnail?: string
  shortDescription: string
  description: string
  outcomes: string[]
  requirements: string[]
  language: string
  durationHours: number
  /** Content delivery mode — defaults to 'standard' when absent. */
  contentType?: CourseContentType
  /** Uploaded course file path in the private `course-files` bucket (PDF or video). */
  contentFileUrl?: string
  contentFileName?: string
  contentFileSize?: number
  /** External video link (YouTube/Vimeo/direct URL) for video courses. */
  contentLink?: string
  published: boolean
  featured: boolean
  order: number
  createdAt: string
  updatedAt: string
}

export interface Module {
  id: string
  courseId: string
  title: string
  description?: string
  order: number
  createdAt: string
  updatedAt: string
}

export type LessonContentType = 'video' | 'text'

export interface Lesson {
  id: string
  courseId: string
  moduleId: string
  title: string
  contentType: LessonContentType
  videoUrl?: string
  content?: string
  duration?: number
  order: number
  freePreview: boolean
  resourceName?: string
  resourceUrl?: string
  createdAt: string
  updatedAt: string
}

export type EnrollmentStatus = 'active' | 'pending'

export interface Enrollment {
  id: string
  userId: string
  courseId: string
  status: EnrollmentStatus
  source: 'free' | 'payment'
  paymentId?: string
  createdAt: string
  updatedAt: string
}

export interface LessonProgress {
  id: string
  userId: string
  lessonId: string
  courseId: string
  completed: boolean
  completedAt?: string
  createdAt: string
  updatedAt: string
}

export type PaymentStatus = 'pending' | 'approved' | 'rejected'

// ─── Software Store ───────────────────────────────────────────────────────────

export type SoftwareType = 'free' | 'paid'

export interface Software {
  id: string
  name: string
  slug: string
  categoryId?: string
  type: SoftwareType
  price: number
  comparePrice?: number
  currency: string
  icon?: string
  image?: string
  shortDescription: string
  description: string
  features: string[]
  requirements: string[]
  version?: string
  /** Uploaded file path (private bucket) or external download URL for the installer */
  fileUrl?: string
  fileName?: string
  fileSize?: number
  /** Uploaded installation guide path or external URL */
  guideUrl?: string
  guideName?: string
  downloads: number
  published: boolean
  featured: boolean
  order: number
  createdAt: string
  updatedAt: string
}

export type SoftwareRequestStatus = 'pending' | 'approved' | 'rejected'

export interface SoftwareRequest {
  id: string
  userId: string
  softwareId: string
  amount: number
  currency: string
  method: string
  reference?: string
  screenshotUrl?: string
  note?: string
  status: SoftwareRequestStatus
  adminNote?: string
  reviewedAt?: string
  reviewedBy?: string
  createdAt: string
  updatedAt: string
}

export interface PaymentRequest {
  id: string
  userId: string
  courseId: string
  amount: number
  currency: string
  method: string
  reference?: string
  screenshotUrl?: string
  note?: string
  status: PaymentStatus
  adminNote?: string
  reviewedAt?: string
  createdAt: string
  updatedAt: string
}

export interface Message {
  id: string
  name: string
  email: string
  subject: string
  message: string
  read: boolean
  archived: boolean
  createdAt: string
}

// ─── AI Automation ───────────────────────────────────────────────────────────

export type AiInquiryStatus = 'new' | 'in_review' | 'contacted' | 'closed'

export interface AiInquiry {
  id: string
  name: string
  email: string
  phone?: string
  company?: string
  /** Slug of the automation service the inquiry is about. */
  service: string
  serviceLabel: string
  budget?: string
  message: string
  status: AiInquiryStatus
  adminNote?: string
  reviewedAt?: string
  reviewedBy?: string
  createdAt: string
  updatedAt: string
}

export interface AiInquiryWithRefs extends AiInquiry {
  reviewedByName?: string
}

// ─── Certificates ────────────────────────────────────────────────────────────

export type CertificateStatus = 'pending' | 'approved' | 'rejected'

export interface CertificateApplication {
  id: string
  userId: string
  courseId: string
  status: CertificateStatus
  note?: string
  adminNote?: string
  reviewedAt?: string
  reviewedBy?: string
  /** Uploaded certificate path in the private `certificates` bucket, or external URL. */
  certificateUrl?: string
  certificateName?: string
  /** Issued certificate serial (generated on approval). */
  serial?: string
  issuedAt?: string
  createdAt: string
  updatedAt: string
}

export interface CertificateApplicationWithRefs extends CertificateApplication {
  user?: { id: string; name: string; email: string } | null
  course?: Pick<Course, 'id' | 'title' | 'slug' | 'thumbnail' | 'contentType'> | null
}

export interface Testimonial {
  id: string
  name: string
  role: string
  company?: string
  avatar?: string
  quote: string
  rating: number
  order: number
  visible: boolean
  createdAt: string
  updatedAt: string
}

export interface Faq {
  id: string
  question: string
  answer: string
  order: number
  visible: boolean
  createdAt: string
  updatedAt: string
}

// ─── CMS Settings ────────────────────────────────────────────────────────────

export interface NavLink {
  id: string
  label: string
  href: string
  visible: boolean
}

export interface SocialLink {
  id: string
  platform: string
  url: string
  visible: boolean
}

export interface CtaConfig {
  label: string
  href: string
}

export interface StatItem {
  id: string
  value: string
  label: string
}

export interface FeatureItem {
  id: string
  icon: string
  title: string
  description: string
}

export interface ValueItem {
  id: string
  icon: string
  title: string
  description: string
}

export interface TeamItem {
  id: string
  name: string
  role: string
  photo?: string
  bio?: string
}

export interface BrandingSettings {
  siteName: string
  tagline: string
  logoLight: string
  logoDark: string
  favicon: string
}

export interface ThemeSettings {
  primary: string
  fontHeading: string
  radius: number
}

export interface SeoSettings {
  title: string
  description: string
  keywords: string
  ogImage: string
}

export interface HeroSettings {
  badge: string
  title: string
  highlight: string
  subtitle: string
  primaryCta: CtaConfig
  secondaryCta: CtaConfig
  image: string
  stats: StatItem[]
  visible: boolean
}

export interface SectionSettings {
  eyebrow?: string
  title: string
  subtitle?: string
  visible: boolean
}

export interface HomeServicesSettings extends SectionSettings {
  items?: never
}

export interface AboutPageSettings {
  heroTitle: string
  heroSubtitle: string
  intro: string
  story: string
  image: string
  mission: { title: string; text: string; icon: string }
  vision: { title: string; text: string; icon: string }
  values: ValueItem[]
  team: TeamItem[]
}

export interface ContactSettings {
  intro: string
  email: string
  phone: string
  whatsapp: string
  address: string
  hours: string
  mapUrl: string
}

export interface FooterSettings {
  about: string
  copyright: string
  bottomNote: string
}

export interface AiAssistantSettings {
  name: string
  welcome: string
  quickQuestions: string[]
  visible: boolean
}

// ─── AI Automation section ──────────────────────────────────────────────────

export interface AiAutomationItem {
  id: string
  title: string
  slug: string
  icon: string
  tagline: string
  description: string
  features: string[]
}

export interface AiAutomationProcessStep {
  id: string
  title: string
  description: string
}

export interface AiAutomationSettings extends SectionSettings {
  items: AiAutomationItem[]
  process: AiAutomationProcessStep[]
}

export interface AppSettings {
  branding: BrandingSettings
  theme: ThemeSettings
  seo: SeoSettings
  nav: { links: NavLink[]; cta: CtaConfig; visible: boolean }
  social: SocialLink[]
  hero: HeroSettings
  marquee: { items: string[]; visible: boolean }
  homeServices: SectionSettings
  homeAbout: SectionSettings & { image: string; points: string[] }
  homeCourses: SectionSettings
  homeWhy: SectionSettings & { items: FeatureItem[] }
  homeTestimonials: SectionSettings
  homeFaq: SectionSettings
  homeSoftware: SectionSettings
  homeAi: SectionSettings
  homeCta: { title: string; subtitle: string; primaryCta: CtaConfig; secondaryCta?: CtaConfig; visible: boolean; image?: string }
  about: AboutPageSettings
  servicesPage: SectionSettings
  coursesPage: SectionSettings
  softwarePage: SectionSettings
  contact: ContactSettings
  footer: FooterSettings
  payments: { methods: string[]; instructions: string }
  aiAssistant: AiAssistantSettings
  aiAutomation: AiAutomationSettings
}

export type SettingsKey = keyof AppSettings

// ─── API / Course payloads ───────────────────────────────────────────────────

export interface LessonMeta {
  id: string
  moduleId: string
  title: string
  contentType: LessonContentType
  duration?: number
  order: number
  freePreview: boolean
  hasResource: boolean
  locked: boolean
}

export interface ModuleWithLessons extends Module {
  lessons: LessonMeta[]
}

export interface CourseDetail {
  course: Course
  category?: Category
  modules: ModuleWithLessons[]
  stats: { students: number; lessons: number; modules: number }
  enrollment?: Enrollment | null
  completedLessonIds?: string[]
}

export interface CourseWithCategory extends Course {
  category?: Pick<Category, 'id' | 'name' | 'slug'> | null
  lessonCount?: number
  students?: number
}

export interface SoftwareWithCategory extends Software {
  category?: Pick<Category, 'id' | 'name' | 'slug'> | null
}

export interface SoftwareRequestWithRefs extends SoftwareRequest {
  user?: { id: string; name: string; email: string } | null
  software?: Pick<Software, 'id' | 'name' | 'slug' | 'icon' | 'image' | 'type' | 'price' | 'currency'> | null
}

export type DbStatus = 'ready' | 'missing-schema' | 'missing-credentials' | 'error' | 'connecting'

export interface HealthInfo {
  ok: boolean
  storage: StorageKind
  supabaseConfigured: boolean
  schemaReady: boolean
  dbStatus: DbStatus
  aiConfigured: boolean
  version: string
  time: string
}

export interface AdminStats {
  users: number
  students: number
  courses: number
  publishedCourses: number
  enrollments: number
  pendingPayments: number
  approvedPayments: number
  unreadMessages: number
  media: number
  software: number
  publishedSoftware: number
  pendingSoftwareRequests: number
  softwareDownloads: number
  aiInquiries: number
  newAiInquiries: number
  pendingCertificates: number
  revenue: number
  recentPayments: (PaymentRequest & { userName?: string; courseTitle?: string })[]
  recentMessages: Message[]
}

// ─── Auth payloads ───────────────────────────────────────────────────────────

export interface AuthResponse {
  user: SafeUser
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}
