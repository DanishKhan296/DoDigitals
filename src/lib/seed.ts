// ─────────────────────────────────────────────────────────────────────────────
// Do Digitals — Idempotent seed: default admin, CMS settings, services,
// categories, courses (modules + lessons), testimonials, FAQs.
// ─────────────────────────────────────────────────────────────────────────────

import { hashPassword } from './auth'
import { getStore } from './store'
import { defaultSettings } from './default-settings'
import type { Course, Faq, Lesson, Module, Service, Software, Testimonial } from './types'

const SEED_VERSION = '2026-03.1'

const SAMPLE_VIDEOS = [
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
]

// ─── Content seeders ─────────────────────────────────────────────────────────

interface SeedService {
  title: string
  slug: string
  shortDescription: string
  description: string
  icon: string
  features: string[]
  featured?: boolean
}

const SEED_SERVICES: SeedService[] = [
  {
    title: 'Web Development',
    slug: 'web-development',
    shortDescription: 'Lightning-fast, secure and scalable websites & web apps built with modern stacks.',
    description:
      'We design and build production-grade websites, e-commerce stores and custom web applications. From marketing sites to full platforms, every build is responsive, SEO-ready, secure and easy to manage.',
    icon: 'Code2',
    features: ['Custom websites & web apps', 'E-commerce development', 'CMS & admin panels', 'Performance optimization', 'Maintenance & support'],
    featured: true,
  },
  {
    title: 'Graphic Design & Branding',
    slug: 'graphic-design-branding',
    shortDescription: 'Memorable brand identities, logos and marketing creatives that make you stand out.',
    description:
      'From complete brand identity systems to day-to-day marketing creatives, our designers craft visuals that build recognition and trust across every touchpoint.',
    icon: 'Palette',
    features: ['Logo & brand identity', 'Social media creatives', 'Marketing materials', 'Packaging design', 'Brand guidelines'],
    featured: true,
  },
  {
    title: 'Digital Marketing',
    slug: 'digital-marketing',
    shortDescription: 'Data-driven campaigns on Meta and Google that turn ad spend into real revenue.',
    description:
      'We plan, launch and optimize paid campaigns across Meta and Google, backed by landing pages, tracking and analytics. Every campaign is measured in leads and sales — not likes.',
    icon: 'TrendingUp',
    features: ['Meta & Google Ads', 'Campaign strategy', 'Landing page design', 'Conversion tracking', 'Monthly reporting'],
    featured: true,
  },
  {
    title: 'SEO Optimization',
    slug: 'seo-optimization',
    shortDescription: 'Technical and content SEO that climbs rankings and keeps you there.',
    description:
      'Complete search engine optimization: technical audits, keyword strategy, on-page optimization and content plans that compound into sustainable organic growth.',
    icon: 'Search',
    features: ['Technical SEO audits', 'Keyword research & strategy', 'On-page optimization', 'Content planning', 'Rank tracking & reports'],
  },
  {
    title: 'Social Media Management',
    slug: 'social-media-management',
    shortDescription: 'Consistent, on-brand content and community management across all platforms.',
    description:
      'We handle your entire social presence — content calendars, post design, reels, captions, scheduling and community management — so your brand stays active and on-brand every day.',
    icon: 'Share2',
    features: ['Content calendars', 'Post & reel design', 'Copywriting & captions', 'Scheduling & publishing', 'Community management'],
  },
  {
    title: 'Video Editing',
    slug: 'video-editing',
    shortDescription: 'Scroll-stopping reels, promos and YouTube edits with professional polish.',
    description:
      'Short-form reels, YouTube videos, ads and promos — edited with rhythm, captions, sound design and motion graphics that keep viewers watching.',
    icon: 'Clapperboard',
    features: ['Reels & shorts editing', 'YouTube long-form', 'Ad creatives', 'Motion graphics', 'Subtitles & sound design'],
  },
  {
    title: 'AI Chatbot Solutions',
    slug: 'ai-chatbot-solutions',
    shortDescription: 'Custom AI assistants that answer customers, capture leads and save hours daily.',
    description:
      'We build and integrate intelligent AI assistants for websites and businesses — trained on your content, connected to your tools, and tuned to convert visitors into customers.',
    icon: 'Bot',
    features: ['Website AI assistants', 'Lead-capture bots', 'Training on your content', 'Integrations & automation', 'Ongoing tuning'],
  },
]

interface SeedCategory {
  name: string
  slug: string
  description: string
}

const SEED_CATEGORIES: SeedCategory[] = [
  { name: 'Development', slug: 'development', description: 'Web development, programming and technical skills.' },
  { name: 'Design', slug: 'design', description: 'Graphic design, branding, UI/UX and creative tools.' },
  { name: 'Marketing & Growth', slug: 'marketing-growth', description: 'Digital marketing, SEO and social media growth.' },
  { name: 'Freelancing', slug: 'freelancing', description: 'Build your freelance career and earn online.' },
]

const SEED_SOFTWARE_CATEGORIES: SeedCategory[] = [
  { name: 'Design Tools', slug: 'design-tools', description: 'Templates, UI kits and creative software.' },
  { name: 'Developer Tools', slug: 'developer-tools', description: 'Starter kits, scripts and utilities for developers.' },
  { name: 'Marketing Kits', slug: 'marketing-kits', description: 'Ad templates, content calendars and growth toolkits.' },
  { name: 'Business & Productivity', slug: 'business-productivity', description: 'Invoices, trackers and productivity apps.' },
]

interface SeedSoftware {
  name: string
  slug: string
  categorySlug: string
  type: 'free' | 'paid'
  price: number
  comparePrice?: number
  icon: string
  shortDescription: string
  description: string
  features: string[]
  requirements: string[]
  version: string
  featured?: boolean
}

const SEED_SOFTWARE: SeedSoftware[] = [
  {
    name: 'Brand Starter Kit',
    slug: 'brand-starter-kit',
    categorySlug: 'design-tools',
    type: 'free',
    price: 0,
    icon: 'Palette',
    shortDescription: 'A complete branding starter pack — logo templates, color systems and social media canvases.',
    description:
      'The Brand Starter Kit bundles the exact templates our design team uses on new client projects. Inside you get editable logo grids, a color palette worksheet, typography pairing guide and ready-made social media canvases sized for every major platform. Download it, open it in your favorite design tool and ship a consistent brand in hours instead of weeks.',
    features: [
      '12 editable logo grid templates',
      'Color palette worksheet with tested pairings',
      'Typography pairing cheat sheet',
      'Social media canvases (Instagram, Facebook, LinkedIn, YouTube)',
      'Print-ready business card and letterhead layouts',
    ],
    requirements: ['Canva, Figma or Adobe Illustrator (any works)', 'Basic familiarity with layers'],
    version: '2.1',
    featured: true,
  },
  {
    name: 'Content Calendar Pro',
    slug: 'content-calendar-pro',
    categorySlug: 'marketing-kits',
    type: 'free',
    price: 0,
    icon: 'CalendarDays',
    shortDescription: 'A 90-day social media content calendar with 200+ ready prompts, hooks and caption formulas.',
    description:
      'Never stare at a blank content calendar again. Content Calendar Pro maps 90 days of posts across four platforms with proven hooks, caption formulas and a posting-time cheat sheet. Built by our marketing team from campaigns that actually grew client accounts.',
    features: [
      '90-day pre-filled content calendar',
      '200+ proven post prompts and hooks',
      '10 caption formulas that drive engagement',
      'Best posting times cheat sheet',
      'Weekly analytics tracking tab',
    ],
    requirements: ['Google Sheets or Microsoft Excel'],
    version: '1.4',
  },
  {
    name: 'Invoice & Proposal Manager',
    slug: 'invoice-proposal-manager',
    categorySlug: 'business-productivity',
    type: 'paid',
    price: 19,
    comparePrice: 39,
    icon: 'ReceiptText',
    shortDescription: 'Professional invoice, quotation and proposal templates with automatic totals and client tracking.',
    description:
      'Look like an agency from day one. The Invoice & Proposal Manager includes premium invoice, quotation and proposal templates that calculate totals and taxes automatically, plus a client tracker that logs every deal, payment status and due date in one dashboard. Used by hundreds of freelancers trained at the Do Digitals academy.',
    features: [
      'Auto-calculating invoice, quote and proposal templates',
      'Client and deal tracking dashboard',
      'Payment status and overdue reminders',
      'Multi-currency support',
      'PDF export in one click',
    ],
    requirements: ['Google Sheets or Microsoft Excel', 'A free Google account for cloud sync'],
    version: '3.0',
    featured: true,
  },
  {
    name: 'Landing Page Starter (Next.js)',
    slug: 'landing-page-starter-nextjs',
    categorySlug: 'developer-tools',
    type: 'paid',
    price: 29,
    icon: 'Code2',
    shortDescription: 'A production-ready Next.js landing page starter with CMS-ready sections, SEO and animations.',
    description:
      'The same boilerplate our developers start every client build with. Landing Page Starter ships with a responsive hero, services, testimonials, FAQ and contact sections, dark mode, subtle Framer Motion animations and SEO metadata wired up. Clone it, swap the content, deploy — a professional site in an afternoon.',
    features: [
      'Next.js + TypeScript + Tailwind CSS',
      'Responsive, animated sections (hero, services, FAQ, contact)',
      'Dark mode and theme variables',
      'SEO metadata and Open Graph ready',
      'Deploy-ready for Vercel with one click',
    ],
    requirements: ['Node.js 20+ and basic React knowledge', 'A code editor (VS Code recommended)'],
    version: '1.2',
  },
]

interface SeedLesson {
  title: string
  contentType: 'video' | 'text'
  duration: number
  freePreview?: boolean
  content?: string
}

interface SeedModule {
  title: string
  description: string
  lessons: SeedLesson[]
}

interface SeedCourse {
  title: string
  slug: string
  categorySlug: string
  level: string
  type: 'free' | 'paid'
  price: number
  comparePrice?: number
  thumbnail: string
  shortDescription: string
  description: string
  outcomes: string[]
  requirements: string[]
  durationHours: number
  featured?: boolean
  modules: SeedModule[]
}

const SEED_COURSES: SeedCourse[] = [
  {
    title: 'Complete Web Development Bootcamp',
    slug: 'complete-web-development-bootcamp',
    categorySlug: 'development',
    level: 'Beginner',
    type: 'paid',
    price: 49,
    comparePrice: 99,
    thumbnail: '/seed/course-webdev.png',
    shortDescription: 'Go from zero to building real, deployable websites and web apps with HTML, CSS, JavaScript and React.',
    description:
      'This is the course we wish existed when we started. Built by the same developers who ship client projects at Do Digitals every week, it takes you from your first line of HTML to deploying complete, portfolio-ready web applications. Every module ends with a practical project, and the final capstone is a real business website you can show to clients or employers.',
    outcomes: [
      'Build responsive, modern websites from scratch',
      'Master HTML5, CSS3, modern JavaScript and React',
      'Work with APIs, version control and deployment',
      'Create a portfolio with 6+ real projects',
      'Understand how professional teams actually work',
    ],
    requirements: ['A computer with internet access', 'No programming experience needed', 'Willingness to practice daily'],
    durationHours: 42,
    featured: true,
    modules: [
      {
        title: 'Getting Started with the Web',
        description: 'How the web works and your first webpage.',
        lessons: [
          { title: 'Welcome & Course Roadmap', contentType: 'video', duration: 480, freePreview: true },
          { title: 'How the Internet & Browsers Work', contentType: 'video', duration: 720 },
          { title: 'Setting Up Your Developer Environment', contentType: 'video', duration: 900 },
          { title: 'Your First HTML Page', contentType: 'video', duration: 1080 },
        ],
      },
      {
        title: 'HTML & CSS Deep Dive',
        description: 'Structure and style real pages.',
        lessons: [
          { title: 'HTML Essentials: Tags, Forms & Semantics', contentType: 'video', duration: 1500 },
          { title: 'CSS Fundamentals & the Box Model', contentType: 'video', duration: 1320 },
          { title: 'Flexbox & Grid Layouts in Practice', contentType: 'video', duration: 1800 },
          { title: 'Responsive Design & Mobile-First Workflow', contentType: 'video', duration: 1200 },
          { title: 'Project: Business Landing Page', contentType: 'video', duration: 2400 },
        ],
      },
      {
        title: 'JavaScript & React Essentials',
        description: 'Interactivity and modern frameworks.',
        lessons: [
          { title: 'JavaScript Core: Variables, Functions & Logic', contentType: 'video', duration: 1800 },
          { title: 'DOM Manipulation & Events', contentType: 'video', duration: 1500 },
          { title: 'React: Components, Props & State', contentType: 'video', duration: 2100 },
          { title: 'Consuming APIs & Working with Data', contentType: 'video', duration: 1500 },
          {
            title: 'Deployment Guide & Next Steps',
            contentType: 'text',
            duration: 300,
            content:
              '## Deploying Your Projects\n\nIn this final reading we cover how to put your work online:\n\n1. **Static hosting** — push your build output to Vercel or Netlify for instant global deploys.\n2. **Custom domains** — connect a domain and enable HTTPS.\n3. **Next steps** — rebuild your landing page from scratch without following along, then add a contact form with validation.\n\n> Tip: employers love documentation. Add a short README with screenshots to every project.',
          },
        ],
      },
    ],
  },
  {
    title: 'Graphic Design Masterclass: Canva & Figma',
    slug: 'graphic-design-masterclass-canva-figma',
    categorySlug: 'design',
    level: 'Beginner',
    type: 'paid',
    price: 29,
    comparePrice: 59,
    thumbnail: '/seed/course-design.png',
    shortDescription: 'Design scroll-stopping creatives, brand kits and UI mockups with the two most in-demand tools.',
    description:
      'Learn design by designing. This masterclass walks you through real briefs from our agency studio — social media kits, brand identities, presentations and simple UI screens — using Canva and Figma like a professional. Includes our personal templates, color systems and client-ready delivery workflow.',
    outcomes: [
      'Design professional social media creatives',
      'Build complete brand identity kits',
      'Master Canva and Figma workflows',
      'Understand color, typography and layout systems',
      'Deliver client-ready files with confidence',
    ],
    requirements: ['A free Canva account', 'A free Figma account', 'No design experience needed'],
    durationHours: 24,
    featured: true,
    modules: [
      {
        title: 'Design Foundations',
        description: 'Principles that make design look expensive.',
        lessons: [
          { title: 'What Makes Design Look Professional', contentType: 'video', duration: 720, freePreview: true },
          { title: 'Color Theory for Brands', contentType: 'video', duration: 1080 },
          { title: 'Typography & Layout Systems', contentType: 'video', duration: 1080 },
        ],
      },
      {
        title: 'Canva for Real-World Work',
        description: 'Fast, beautiful creatives.',
        lessons: [
          { title: 'Canva Interface & Productivity Shortcuts', contentType: 'video', duration: 900 },
          { title: 'Social Media Kit: Posts, Stories & Reels Covers', contentType: 'video', duration: 1800 },
          { title: 'Project: Complete Brand Kit in Canva', contentType: 'video', duration: 2400 },
        ],
      },
      {
        title: 'Figma & Client Workflow',
        description: 'From brief to delivery.',
        lessons: [
          { title: 'Figma Essentials: Frames, Components & Styles', contentType: 'video', duration: 1800 },
          { title: 'Designing Simple UI Mockups', contentType: 'video', duration: 1800 },
          { title: 'Project: Landing Page Mockup in Figma', contentType: 'video', duration: 2100 },
          { title: 'Presenting & Delivering to Clients', contentType: 'video', duration: 900 },
        ],
      },
    ],
  },
  {
    title: 'Digital Marketing for Beginners',
    slug: 'digital-marketing-for-beginners',
    categorySlug: 'marketing-growth',
    level: 'Beginner',
    type: 'free',
    price: 0,
    thumbnail: '/seed/course-marketing.png',
    shortDescription: 'A free starter course: understand digital marketing channels and run your first real campaign.',
    description:
      'A completely free introduction to digital marketing, taught with the same frameworks we use for paying clients. You will learn how paid ads, SEO, email and social fit together — and finish by planning and launching a small real campaign of your own.',
    outcomes: [
      'Understand all core digital marketing channels',
      'Plan a simple marketing funnel',
      'Launch a first real campaign',
      'Read basic analytics with confidence',
    ],
    requirements: ['No experience required', 'A free Meta Business account (optional)'],
    durationHours: 8,
    modules: [
      {
        title: 'Marketing Fundamentals',
        description: 'The big picture.',
        lessons: [
          { title: 'Welcome to Digital Marketing', contentType: 'video', duration: 600, freePreview: true },
          { title: 'The Marketing Funnel Explained', contentType: 'video', duration: 900 },
          {
            title: 'Reading: Choosing Your First Channel',
            contentType: 'text',
            duration: 300,
            content:
              '## Where Should You Start?\n\nA simple rule:\n\n- Selling a **product with broad demand** → start with paid social ads.\n- Selling a **service people search for** → start with SEO + Google Ads.\n- Building a **personal brand** → start with short-form content.\n\nPick **one** channel, give it 30 focused days, and measure one number that matters (leads or sales).',
          },
        ],
      },
      {
        title: 'Running Your First Campaign',
        description: 'Hands-on practice.',
        lessons: [
          { title: 'Meta Ads Manager Walkthrough', contentType: 'video', duration: 1200 },
          { title: 'Writing Ad Copy That Converts', contentType: 'video', duration: 900 },
          { title: 'Reading Results & Optimizing', contentType: 'video', duration: 900 },
        ],
      },
    ],
  },
  {
    title: 'Social Media Growth Blueprint',
    slug: 'social-media-growth-blueprint',
    categorySlug: 'marketing-growth',
    level: 'All Levels',
    type: 'paid',
    price: 19,
    thumbnail: '/seed/course-social.png',
    shortDescription: 'Grow Instagram, TikTok and YouTube with repeatable content systems — not luck.',
    description:
      'The exact content system our social team runs for client accounts: niche positioning, hooks, production batch-work, posting cadence and analytics loops. Build an audience that turns into clients and customers.',
    outcomes: [
      'Design a content system you can sustain',
      'Write hooks that stop the scroll',
      'Batch-produce a month of content in days',
      'Turn followers into enquiries and sales',
    ],
    requirements: ['A smartphone or camera', 'Consistency — this course is action-based'],
    durationHours: 15,
    modules: [
      {
        title: 'Positioning & Strategy',
        description: 'Who you are for whom.',
        lessons: [
          { title: 'Choosing a Niche That Grows', contentType: 'video', duration: 900, freePreview: true },
          { title: 'Profile Optimization for Conversions', contentType: 'video', duration: 720 },
          { title: 'The 4-Content System', contentType: 'video', duration: 900 },
        ],
      },
      {
        title: 'Content Production',
        description: 'Create in batches.',
        lessons: [
          { title: 'Hooks, Retention & Storytelling', contentType: 'video', duration: 1200 },
          { title: 'Batch Production Workflow', contentType: 'video', duration: 1500 },
          { title: 'Project: Your First 9-Post Grid', contentType: 'video', duration: 1800 },
        ],
      },
    ],
  },
  {
    title: 'Video Editing with CapCut & Premiere Pro',
    slug: 'video-editing-capcut-premiere',
    categorySlug: 'design',
    level: 'Beginner',
    type: 'paid',
    price: 24,
    comparePrice: 49,
    thumbnail: '/seed/course-video.png',
    shortDescription: 'Edit reels, YouTube videos and ads with rhythm, captions and polish that clients pay for.',
    description:
      'From raw footage to finished, client-ready videos. Learn pacing, captions, color, sound design and export settings for every platform — plus how to package your editing into a freelancing service.',
    outcomes: [
      'Edit professional reels and long-form videos',
      'Master captions, transitions and sound design',
      'Color grade for a polished look',
      'Export correctly for every platform',
    ],
    requirements: ['CapCut (free) installed', 'Premiere Pro optional for advanced lessons'],
    durationHours: 18,
    modules: [
      {
        title: 'Editing Essentials',
        description: 'The fundamentals of pace.',
        lessons: [
          { title: 'Interface & Workspace Setup', contentType: 'video', duration: 720, freePreview: true },
          { title: 'Cutting for Rhythm & Retention', contentType: 'video', duration: 1200 },
          { title: 'Captions & Motion Text', contentType: 'video', duration: 1080 },
        ],
      },
      {
        title: 'Polish & Delivery',
        description: 'Make it look expensive.',
        lessons: [
          { title: 'Sound Design & Music Licensing', contentType: 'video', duration: 1080 },
          { title: 'Color Grading Fundamentals', contentType: 'video', duration: 1200 },
          { title: 'Export Settings for Every Platform', contentType: 'video', duration: 600 },
          { title: 'Project: Client-Ready Reel', contentType: 'video', duration: 1800 },
        ],
      },
    ],
  },
  {
    title: 'Start Freelancing on Fiverr & Upwork',
    slug: 'start-freelancing-fiverr-upwork',
    categorySlug: 'freelancing',
    level: 'Beginner',
    type: 'free',
    price: 0,
    thumbnail: '/seed/course-freelance.png',
    shortDescription: 'A free roadmap to landing your first freelancing clients — profiles, proposals, pricing and delivery.',
    description:
      'Everything we wish every new freelancer knew before starting. Set up profiles that rank, write proposals that win, price your work with confidence and deliver like an agency — straight from the team behind Do Digitals.',
    outcomes: [
      'Create profiles that rank and convert',
      'Write winning proposals in minutes',
      'Price services without guessing',
      'Deliver work that earns 5-star reviews',
    ],
    requirements: ['A skill you can offer (or take one of our courses first)', 'Willingness to send proposals daily'],
    durationHours: 6,
    modules: [
      {
        title: 'Foundation',
        description: 'Set up to win.',
        lessons: [
          { title: 'The Freelancing Landscape in 2025+', contentType: 'video', duration: 600, freePreview: true },
          { title: 'Building a Profile That Ranks', contentType: 'video', duration: 1080 },
          {
            title: 'Reading: Your First Week Plan',
            contentType: 'text',
            duration: 240,
            content:
              '## Your First Week\n\nDay 1–2: pick **one** service and write your gig/profile copy.\n\nDay 3–4: create 3 portfolio samples (spec work is fine).\n\nDay 5–7: send **5 proposals per day** using the template from the video.\n\nConsistency beats intensity — five focused proposals daily will outperform fifty rushed ones.',
          },
        ],
      },
      {
        title: 'Winning & Delivering',
        description: 'From proposal to review.',
        lessons: [
          { title: 'Proposal Templates That Convert', contentType: 'video', duration: 900 },
          { title: 'Pricing, Upsells & Scope Control', contentType: 'video', duration: 900 },
          { title: 'Delivery, Reviews & Long-Term Clients', contentType: 'video', duration: 900 },
        ],
      },
    ],
  },
]

const SEED_TESTIMONIALS = [
  {
    name: 'David Miller',
    role: 'Founder',
    company: 'Northwind Retail',
    quote: 'Do Digitals rebuilt our store and doubled our conversion rate in three months. The clearest communication we have ever had with an agency.',
    rating: 5,
  },
  {
    name: 'Ayesha Tariq',
    role: 'Student',
    company: 'Web Development Bootcamp',
    quote: 'I went from zero coding knowledge to landing my first freelance client while still doing the React module. The mentors actually reply.',
    rating: 5,
  },
  {
    name: 'James Okafor',
    role: 'Marketing Manager',
    company: 'SwiftPay',
    quote: 'Their ad team scaled our spend profitably and finally gave us reporting we can act on. Feels like an in-house team, not an agency.',
    rating: 5,
  },
  {
    name: 'Maria Santos',
    role: 'Student',
    company: 'Graphic Design Masterclass',
    quote: 'The templates and real briefs made all the difference. Two months in, I am designing paid social kits for three regular clients.',
    rating: 5,
  },
]

const SEED_FAQS = [
  {
    question: 'How do paid courses work?',
    answer:
      'Paid courses unlock after your payment is approved. Submit a payment request with your transaction reference and receipt screenshot from the course page — our team reviews within 24 hours and your access unlocks automatically once approved.',
  },
  {
    question: 'Are the free courses really free?',
    answer: 'Yes. Free courses are complete courses — enroll with a free account and start learning immediately, no hidden charges.',
  },
  {
    question: 'Do I get a certificate?',
    answer: 'Yes, every completed course includes a Do Digitals certificate of completion you can share on LinkedIn and with clients.',
  },
  {
    question: 'How long do I have access to a course?',
    answer: 'Forever. Once enrolled, you keep lifetime access to that course, including future updates to its lessons and resources.',
  },
  {
    question: 'Can Do Digitals build my website and run my marketing?',
    answer:
      'Absolutely — that is our agency side. Explore our services and send us a message through the contact page; we will respond with a tailored plan within one business day.',
  },
  {
    question: 'What payment methods do you accept?',
    answer: 'We currently accept EasyPaisa, JazzCash, Bank Transfer, PayPal and Binance (USDT). After approval, your course unlocks instantly.',
  },
]

// ─── Runner ──────────────────────────────────────────────────────────────────

let seedPromise: Promise<void> | null = null

export function ensureSeed(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null
      throw err
    })
  }
  return seedPromise
}

async function runSeed(): Promise<void> {
  const store = getStore()
  const currentVersion = await store.getSetting<string>('seed_version')
  if (currentVersion === SEED_VERSION) return

  // Settings
  const existing = await store.getSettings()
  const defaults = defaultSettings()
  const merged: Record<string, unknown> = { ...defaults }
  for (const key of Object.keys(defaults)) {
    if (existing[key] !== undefined) merged[key] = existing[key]
  }

  // Nav migration: make sure the Software Store link exists exactly once,
  // right before Contact (applies to sites configured before the store launch).
  const nav = merged.nav as { links: { id: string; label: string; href: string; visible: boolean }[]; cta: { label: string; href: string }; visible: boolean }
  if (Array.isArray(nav?.links) && !nav.links.some((l) => l.href === '/software')) {
    const contactIdx = nav.links.findIndex((l) => l.href === '/contact')
    const softwareLink = { id: `n-sw-${Date.now().toString(36)}`, label: 'Software', href: '/software', visible: true }
    if (contactIdx === -1) nav.links.push(softwareLink)
    else nav.links.splice(contactIdx, 0, softwareLink)
  }

  // Nav migration: add the AI Automation link (right before Contact) for sites
  // configured before the AI Automation launch.
  if (Array.isArray(nav?.links) && !nav.links.some((l) => l.href === '/ai-automation')) {
    const contactIdx = nav.links.findIndex((l) => l.href === '/contact')
    const aiLink = { id: `n-ai-${Date.now().toString(36)}`, label: 'AI Automation', href: '/ai-automation', visible: true }
    if (contactIdx === -1) nav.links.push(aiLink)
    else nav.links.splice(contactIdx, 0, aiLink)
  }

  for (const [key, value] of Object.entries(merged)) {
    await store.setSetting(key, value)
  }

  // Admin user (create if missing; never overwrite an existing password)
  const users = await store.list<{ email: string; role: string; passwordHash: string }>('users')
  const adminEmail = (process.env.ADMIN_EMAIL || 'dodigitals313@gmail.com').toLowerCase()
  const admin = users.find((u) => u.email === adminEmail)
  if (!admin) {
    await store.create('users', {
      email: adminEmail,
      name: process.env.ADMIN_NAME || 'Administrator',
      passwordHash: hashPassword(process.env.ADMIN_PASSWORD || 'BAbar.9370'),
      role: 'admin',
      active: true,
      bio: 'Site administrator',
    })
  }

  // Content (only when empty, so re-runs never destroy user edits)
  const services = await store.list<Service>('services')
  if (services.length === 0) {
    let order = 0
    for (const s of SEED_SERVICES) {
      await store.create<Service>('services', {
        title: s.title,
        slug: s.slug,
        shortDescription: s.shortDescription,
        description: s.description,
        icon: s.icon,
        features: s.features,
        order: order++,
        visible: true,
        featured: Boolean(s.featured),
      })
    }
  }

  const cats = await store.list<{ slug: string }>('categories')
  if (cats.length === 0) {
    let order = 0
    for (const c of SEED_CATEGORIES) {
      await store.create('categories', { name: c.name, slug: c.slug, description: c.description, kind: 'course', order: order++ })
    }
  }

  // Software categories (only when none exist yet)
  const softwareCats = await store.list<{ slug: string; kind?: string }>('categories')
  if (!softwareCats.some((c) => c.kind === 'software')) {
    let order = 0
    for (const c of SEED_SOFTWARE_CATEGORIES) {
      await store.create('categories', { name: c.name, slug: c.slug, description: c.description, kind: 'software', order: order++ })
    }
  }

  // Software Store items (only when empty, so re-runs never destroy admin edits)
  const softwareItems = await store.list<Software>('software')
  if (softwareItems.length === 0) {
    const allCats = await store.list<{ id: string; slug: string }>('categories')
    let swOrder = 0
    for (const s of SEED_SOFTWARE) {
      const category = allCats.find((cat) => cat.slug === s.categorySlug)
      await store.create<Software>('software', {
        name: s.name,
        slug: s.slug,
        categoryId: category?.id,
        type: s.type,
        price: s.price,
        comparePrice: s.comparePrice,
        currency: 'USD',
        icon: s.icon,
        shortDescription: s.shortDescription,
        description: s.description,
        features: s.features,
        requirements: s.requirements,
        version: s.version,
        downloads: 0,
        published: true,
        featured: Boolean(s.featured),
        order: swOrder++,
      })
    }
  }

  const courses = await store.list<Course>('courses')
  if (courses.length === 0) {
    const categories = await store.list<{ id: string; slug: string }>('categories')
    let courseOrder = 0
    for (const c of SEED_COURSES) {
      const category = categories.find((cat) => cat.slug === c.categorySlug)
      const course = await store.create<Course>('courses', {
        title: c.title,
        slug: c.slug,
        categoryId: category?.id,
        level: c.level as Course['level'],
        type: c.type,
        price: c.price,
        comparePrice: c.comparePrice,
        currency: 'USD',
        thumbnail: c.thumbnail,
        shortDescription: c.shortDescription,
        description: c.description,
        outcomes: c.outcomes,
        requirements: c.requirements,
        language: 'English',
        durationHours: c.durationHours,
        published: true,
        featured: Boolean(c.featured),
        order: courseOrder++,
      })
      let moduleOrder = 0
      let videoIdx = courseOrder % SAMPLE_VIDEOS.length
      for (const m of c.modules) {
        const mod = await store.create<Module>('modules', {
          courseId: course.id,
          title: m.title,
          description: m.description,
          order: moduleOrder++,
        })
        let lessonOrder = 0
        for (const l of m.lessons) {
          await store.create<Lesson>('lessons', {
            courseId: course.id,
            moduleId: mod.id,
            title: l.title,
            contentType: l.contentType,
            videoUrl: l.contentType === 'video' ? SAMPLE_VIDEOS[videoIdx++ % SAMPLE_VIDEOS.length] : undefined,
            content: l.content,
            duration: l.duration,
            order: lessonOrder++,
            freePreview: Boolean(l.freePreview),
          })
        }
      }
    }
  }

  const testimonials = await store.list<Testimonial>('testimonials')
  if (testimonials.length === 0) {
    let order = 0
    for (const t of SEED_TESTIMONIALS) {
      await store.create<Testimonial>('testimonials', { ...t, order: order++, visible: true })
    }
  }

  const faqs = await store.list<Faq>('faqs')
  if (faqs.length === 0) {
    let order = 0
    for (const f of SEED_FAQS) {
      await store.create<Faq>('faqs', { ...f, order: order++, visible: true })
    }
  }

  await store.setSetting('seed_version', SEED_VERSION)
}
