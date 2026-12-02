# Do Digitals — Digital Agency & Learning Academy

A complete, production-ready website for **Do Digitals**: a premium digital agency and learning academy with a full admin CMS, Software Store, courses system (free + paid), student dashboard, manual payment approvals, media library, and the **Digital AI** assistant.

This repository is **self-contained** — you own the entire source code and can deploy it to any hosting provider (Vercel, Netlify, a VPS, Hostinger, Railway…) with your own Supabase project. It does not depend on any proprietary platform.

---

## Features

### Public site
- **Home** — CMS-driven hero, stats, services marquee, services preview, about teaser, featured courses, why-us, testimonials, FAQ, CTA (every section can be hidden/edited by the admin)
- **About** — story, mission/vision, values, team (all CMS-editable)
- **Services** — full service catalog with features and popular flags
- **Software Store** — searchable, categorized store; free software (instant download) and paid software (purchase request → admin approval → download unlock); detail pages with screenshots, installation guides and version info
- **Courses** — category filtering, course cards with pricing and lesson counts
- **Course detail** — curriculum preview with locked/free-preview lessons, outcomes, requirements, related courses, enrollment actions
- **Contact** — contact cards, map, validated message form (lands in the admin inbox)
- **AI Automation** — premium section offering WhatsApp AI Chatbots, WhatsApp Business Automation, AI Lead Generation, Automated Customer Support and Custom Business Automation, with per-service details and an inquiry form; inquiries land in the admin AI Inquiries pipeline (status tracking + internal notes)
- **Certificates** — students apply from My Courses / the course player after completing every lesson; admins approve (a certificate serial is issued) or reject with a note and upload the certificate file; issued certificates appear instantly in the student's dashboard with View and Download options
- **PDF & video courses** — in addition to standard module/lesson courses, admins can create PDF courses (uploaded PDF file) or video courses (uploaded video file or YouTube/Vimeo/direct link); Free/Paid pricing, payment flow and access permissions work exactly the same, and course material is only served to enrolled students through signed URLs
- **Digital AI** — floating AI assistant on every public page, grounded in live site data (services, courses, software, pricing, payment policy) via a server-side API — no keys in the client. Works with any OpenAI-compatible API provider.

### Student system
- Registration / login (secure httpOnly session cookies, scrypt password hashing)
- Dashboard: stats, continue-learning, enrolled courses with progress
- Course player: video lessons, markdown text lessons, downloadable resources, mark-complete, auto-advance, prev/next navigation, locked-lesson enforcement
- Payment requests: submit method + reference + receipt screenshot for paid courses; track approval status
- Software downloads: free instantly for signed-in users, paid after admin approval
- Profile: name/bio editing and password change

### Admin panel (`/#/admin`)
- Overview with live stats (students, revenue, pending payments, unread messages…)
- Services manager — create/edit/reorder/show-hide, icon picker, feature lists
- **Software Store manager** — publish/unpublish, categories, pricing, version, screenshots/icon/upload installer & guides, download management, purchase-request approvals
- **AI Inquiries manager** — pipeline status (New / In review / Contacted / Closed), internal notes, delete; new-inquiry and pending-certificate counters on the Overview dashboard
- **Certificates manager** — approve/reject with admin note (approval issues the serial), upload/replace the certificate PDF or image, view the file, delete applications
- Courses manager + **course editor** — full course fields, categories, and a curriculum builder for modules and lessons (video URL or media-library video, text lessons, resources, free-preview flags, reordering)
- Media library — upload, preview, replace, delete images/videos/documents; picked inline anywhere via the media picker
- Payments — approve/reject with admin note; approval instantly unlocks the course
- Software purchase requests — approve/reject; approval instantly unlocks downloads
- Enrollments, Users (roles, deactivation), Testimonials, FAQs, Messages inbox
- **Settings hub** — branding (site name, tagline, light/dark logos, favicon), appearance (accent color presets/custom hex, corner radius, heading font), SEO, navigation links, social links, every home-page section, about page, page intros, contact info, footer, payment methods & instructions, Digital AI name/welcome/quick questions. Changes go live immediately.
- System — database & storage status, one-click schema migration, setup instructions, admin password change

---

## Tech stack

- **Next.js 16 (App Router) + TypeScript + Tailwind CSS 4 + shadcn/ui (New York)**
- **Supabase PostgreSQL** — the **only** database (no local file-store fallback): every collection is a table with a JSONB `data` column; settings live in `site_settings`
- **Supabase Storage** — public `media` bucket (images/logos/videos shown on the site) and private `software-files`, `certificates` and `course-files` buckets (installers/guides, issued student certificates and paid PDF/video course material — served only through entitlement-checked signed URLs)
- Hash-based SPA routing (single page route), 20+ REST API routes with zod validation and role-based access
- **Digital AI** via any OpenAI-compatible API (`AI_API_KEY`) or `z-ai-web-dev-sdk` — **backend only**
- Framer Motion animations, dark/light mode via next-themes

## Security

- Passwords hashed with scrypt + per-user salt; sessions are HMAC-signed httpOnly cookies (7-day expiry)
- Role-based API guards (`requireUser` / `requireAdmin`) on every protected route
- Lesson content, enrollment, progress, software downloads and payment access are enforced **server-side** (paid content is never sent to unauthorized users)
- `supabase/schema.sql` ships with RLS enabled, RESTRICTIVE deny-all policies for anon/authenticated, revoked table privileges (closing the TRUNCATE loophole), and storage policies that let anyone **read** public media but make it impossible for end users to **upload/modify/delete** any object; the private `software-files`, `certificates` and `course-files` buckets are fully blocked from direct access
- Uploads validated (type/size), forms validated with zod (server) and inline validation (client)
- AI runs exclusively on the server; no keys or SDK code are exposed to the client

---

## 1. Requirements

| Tool | Version | Notes |
|---|---|---|
| Node.js | **20 or newer** | required by Next.js 16 (Node 22 recommended) |
| npm / bun / pnpm | any current | `npm` is fine; `bun` is fastest |
| Supabase account | free plan works | database + storage |

## 2. Install dependencies

```bash
unzip complete-website-source-code.zip
cd do-digitals            # or the folder name you extracted
npm install               # or: bun install / pnpm install
```

## 3. Create and connect Supabase

1. Create a project at [supabase.com](https://supabase.com) (any region).
2. Collect three values from the dashboard:
   - **Project URL** → Project Settings → API → *Project URL* (e.g. `https://abcdxyz.supabase.co`)
   - **service_role key** → Project Settings → API → *service_role* (secret — server-side only)
   - **Database password** → the one you set when creating the project (or reset it under Project Settings → Database)
3. Apply the database schema — **either**:
   - **Manual (always works):** open the Supabase dashboard → **SQL Editor** → paste the entire contents of **`supabase/schema.sql`** → Run. This creates all 18 tables (including `ai_inquiries` for the AI Automation pipeline and `certificate_applications` for the certificate system), indexes, RLS policies and all four storage buckets. It is idempotent and never deletes data — safe to re-run at any time.
   - **Automatic:** leave the database password in the environment (below) and start the app — on the first API call it detects the missing schema and applies `supabase/schema.sql` itself through the session pooler (also available as a button in Admin → System).
4. Storage buckets (`media` public; `software-files`, `certificates`, `course-files` private) are created by the same SQL file — nothing else to configure.

## 4. Configure environment variables

Copy `.env.example` to `.env` and fill it in (on Vercel/Netlify/…: add the same variables in the project's Environment Variables UI):

```env
SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-secret-key
SESSION_SECRET=generate-a-long-random-secret      # openssl rand -hex 32

# Optional — enables automatic schema migration:
SUPABASE_DB_PASSWORD=your-database-password

# Optional — initial admin (created on first run when the DB is empty):
ADMIN_EMAIL=admin@dodigitals.com
ADMIN_NAME=Administrator
ADMIN_PASSWORD=choose-a-strong-password

# Optional — Digital AI provider (any OpenAI-compatible API):
# AI_API_KEY=sk-...
# AI_BASE_URL=https://api.openai.com/v1
# AI_MODEL=gpt-4o-mini
```

> **Never expose `SUPABASE_SERVICE_ROLE_KEY`** to the browser. It is read only in server-side code (`src/lib/store.ts`) and must stay in server-only environment variables.

## 5. Run locally

```bash
npm run dev        # http://localhost:3000
```

- The first request auto-applies the schema (if a DB password is configured) and seeds the CMS with default content + the initial admin account.
- If Supabase credentials are missing, the site shows an actionable setup screen instead of fake data — there are no dummy modes.
- Health check: `curl http://localhost:3000/api/health`

## 6. Build and deploy

### Build

```bash
npm run build      # creates a standalone production build
npm start          # serves it (uses .next/standalone/server.js, honors PORT)
```

### Deploy to Vercel (recommended)

1. Push this project to your own GitHub/GitLab/Bitbucket repository.
2. On [vercel.com](https://vercel.com) → **Add New Project** → import your repository.
3. Framework preset is detected automatically (Next.js). Add all environment variables from step 4 (Production + Preview).
4. Deploy. Done — API routes run as Vercel serverless functions; no extra configuration needed.

### Deploy to a VPS / Hostinger / Railway / any Node host

```bash
npm install
npm run build
PORT=3000 NODE_ENV=production npm start        # serves on port 3000
```

- Keep the process alive with **pm2**: `pm2 start npm --name do-digitals -- start`
- Or run it behind **Docker** / a systemd unit; the standalone build only needs Node ≥ 20.
- Reverse-proxy with Nginx/Caddy to terminate HTTPS and forward to the port.

> The app is a full Next.js server (API routes + server-rendered shell) — static-only hosting will not work. Any Node-capable host does.

## 7. First login & ownership checklist

1. Open the site → log in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` (default `admin@dodigitals.com` / `Admin@123!` if left unchanged).
2. **Change the admin password immediately** (Admin → System → change password).
3. Review seeded demo content (services, courses, software, testimonials…) and replace it with your own — every field is editable in the admin panel, and all changes go live instantly.
4. Configure Digital AI (optional): set `AI_API_KEY` (+ optional `AI_BASE_URL` / `AI_MODEL`) and redeploy/restart. Without it the assistant still appears and explains how to enable it.

## 8. Project structure

```
src/
├── app/
│   ├── page.tsx              # Single visible route (SPA shell)
│   ├── layout.tsx            # Fonts, metadata, theme provider
│   ├── globals.css           # Design tokens + utilities
│   └── api/                  # REST API: auth, settings, media, services,
│                             #   categories, courses, modules, lessons,
│                             #   enrollments, progress, payments, messages,
│                             #   testimonials, faqs, users, software,
│                             #   software-requests, download, stats, ai/chat, health
├── lib/
│   ├── types.ts              # Domain types (shared client/server)
│   ├── store.ts              # Data layer — Supabase ONLY (no fallbacks)
│   ├── bootstrap.ts          # Schema probe + automatic migration via pooler
│   ├── auth.ts               # scrypt hashing, signed sessions, cookie utils
│   ├── api-utils.ts          # Response helpers, guards, validation, bootstrap
│   ├── seed.ts               # Idempotent seed (admin, CMS content, courses…)
│   ├── default-settings.ts   # Client-safe default CMS content
│   └── client/               # api client, session store, settings context
├── components/
│   ├── app-shell.tsx         # Router + guards + header/footer + AI widget
│   ├── site/                 # Header, Footer, Logo
│   ├── marketing/            # Home, About, Services, Courses, Software Store, Detail, Contact
│   ├── auth/                 # Login / Register
│   ├── student/              # Dashboard, courses, software, payments, profile, player
│   ├── admin/                # Full admin panel
│   ├── ai/digital-ai.tsx     # Floating Digital AI assistant
│   └── shared/               # Icon-by-name, UI bits, guards, media picker
public/                       # Logos, favicon, seed images, robots.txt
supabase/schema.sql           # Idempotent migration: 18 tables + RLS + 4 buckets
.env.example                  # Environment template (no secrets)
```

## 9. Routes (hash-based)

| Route | Description |
|---|---|
| `/#/` , `/#/about`, `/#/services`, `/#/software`, `/#/software/:id`, `/#/courses`, `/#/courses/:id`, `/#/contact` | Public pages |
| `/#/login`, `/#/register` | Authentication |
| `/#/dashboard` (+ `/courses`, `/software`, `/payments`, `/profile`) | Student area |
| `/#/learn/:courseId` | Course player |
| `/#/admin` (+ `/services`, `/software`, `/software-requests`, `/courses`, `/courses/:id`, `/media`, `/payments`, `/enrollments`, `/messages`, `/testimonials`, `/faqs`, `/users`, `/settings`, `/system`) | Admin panel |

## 10. Troubleshooting

| Symptom | Cause & fix |
|---|---|
| Setup screen / `DB_SETUP` on every API call | Schema not applied — run `supabase/schema.sql` in the SQL Editor, or set `SUPABASE_DB_PASSWORD` and restart |
| `/api/health` says `supabaseConfigured: false` | `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` missing on the **server** environment |
| Uploads fail | Buckets missing — re-run `supabase/schema.sql` (it creates/repairs them idempotently) |
| Auto-migration fails | Check `SUPABASE_DB_PASSWORD` / `DATABASE_URL`; if your project lives in another region, set `SUPABASE_DB_HOST` to the pooler host shown in your connection URI |
| Digital AI replies with setup guidance | No AI provider configured — set `AI_API_KEY` (any OpenAI-compatible provider), optionally `AI_BASE_URL` and `AI_MODEL` |
| Paid course/software stays locked | Admin must approve the payment/purchase request (Payments / Software requests pages) |

---

Do Digitals — Design. Develop. Dominate.
