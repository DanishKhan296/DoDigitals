'use client'

import { motion } from 'framer-motion'
import { ArrowRight, Check, CheckCircle2, Sparkles } from 'lucide-react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/shared/icon'
import { EmptyState, SectionHeading, Stars } from '@/components/shared/ui-bits'
import { navigateTo } from '@/hooks/use-hash-route'
import { api } from '@/lib/client/api'
import { useSettings } from '@/lib/client/settings'
import type { AppSettings, AiAutomationItem, CourseWithCategory, Faq, Service, SoftwareWithCategory, Testimonial } from '@/lib/types'
import { CourseCard } from './course-card'
import { SoftwareCard } from './software-card'
import {
  CourseGridSkeleton,
  ImageOrThumb,
  LoadError,
  Reveal,
  ServiceGridSkeleton,
  TestimonialGridSkeleton,
  RowsSkeleton,
  useAsync,
} from './shared'

export function MarketingHome() {
  const { settings } = useSettings()
  const services = useAsync(() => api.services.list(), 'home:services')
  const courses = useAsync(() => api.courses.list(), 'home:courses')
  const software = useAsync(() => api.software.list(), 'home:software')
  const testimonials = useAsync(() => api.testimonials.list(), 'home:testimonials')
  const faqs = useAsync(() => api.faqs.list(), 'home:faqs')

  return (
    <>
      {settings.hero.visible ? <Hero hero={settings.hero} /> : null}
      {settings.marquee.visible && settings.marquee.items.length > 0 ? (
        <Marquee items={settings.marquee.items} />
      ) : null}
      <ServicesPreview s={settings.homeServices} state={services} />
      <AboutTeaser s={settings.homeAbout} />
      <CoursesPreview s={settings.homeCourses} state={courses} />
      <SoftwarePreview s={settings.homeSoftware} state={software} />
      <AiTeaser s={settings.homeAi} items={settings.aiAutomation?.items ?? []} />
      <WhyUs s={settings.homeWhy} />
      <TestimonialsSection s={settings.homeTestimonials} state={testimonials} />
      <FaqSection s={settings.homeFaq} state={faqs} />
      <CtaBand cta={settings.homeCta} />
    </>
  )
}

// ─── Hero ────────────────────────────────────────────────────────────────────

function Hero({ hero }: { hero: AppSettings['hero'] }) {
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_center,black_25%,transparent_72%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-28 top-10 h-80 w-80 rounded-full bg-primary/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-28 bottom-10 h-96 w-96 rounded-full bg-primary/10 blur-3xl"
      />

      <div className="container-x relative grid items-center gap-12 py-16 sm:py-20 lg:grid-cols-2 lg:gap-16 lg:py-24">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {hero.badge}
          </span>

          <h1 className="mt-6 font-heading text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
            {hero.title} <span className="text-gradient">{hero.highlight}</span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">{hero.subtitle}</p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button
              size="lg"
              className="h-11 rounded-full px-7"
              onClick={() => navigateTo(hero.primaryCta.href)}
            >
              {hero.primaryCta.label}
              <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-11 rounded-full px-7"
              onClick={() => navigateTo(hero.secondaryCta.href)}
            >
              {hero.secondaryCta.label}
            </Button>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="relative isolate"
        >
          <div
            aria-hidden="true"
            className="absolute -inset-8 -z-10 rounded-[3rem] bg-dots opacity-70 [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_75%)]"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-10 -left-10 -z-10 h-52 w-52 rounded-full bg-primary/20 blur-3xl"
          />
          <div className="animate-float overflow-hidden rounded-3xl border shadow-2xl shadow-primary/20 ring-1 ring-border">
            <ImageOrThumb
              src={hero.image}
              alt="Do Digitals — digital agency and learning academy"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </motion.div>
      </div>

      {hero.stats.length > 0 ? (
        <Reveal delay={0.2} className="container-x relative pb-14 sm:pb-16">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {hero.stats.map((stat) => (
              <div
                key={stat.id}
                className="rounded-2xl border bg-card/70 p-5 text-center shadow-sm backdrop-blur sm:p-6"
              >
                <p className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">{stat.value}</p>
                <p className="mt-1.5 text-xs text-muted-foreground sm:text-sm">{stat.label}</p>
              </div>
            ))}
          </div>
        </Reveal>
      ) : null}
    </section>
  )
}

// ─── Marquee ─────────────────────────────────────────────────────────────────

function MarqueeRow({ items, hidden }: { items: string[]; hidden: boolean }) {
  return (
    <div className="flex shrink-0 items-center gap-10 pr-10" aria-hidden={hidden}>
      {items.map((item, i) => (
        <span key={`${item}-${i}`} className="flex items-center gap-10">
          <span className="whitespace-nowrap font-heading text-sm font-semibold uppercase tracking-[0.18em]">
            {item}
          </span>
          <span className="h-1.5 w-1.5 rotate-45 bg-primary" aria-hidden="true" />
        </span>
      ))}
    </div>
  )
}

function Marquee({ items }: { items: string[] }) {
  return (
    <section aria-label="Our capabilities" className="border-y bg-foreground text-background">
      <div className="flex overflow-hidden py-4">
        <div className="flex animate-marquee">
          <MarqueeRow items={items} hidden={false} />
          <MarqueeRow items={items} hidden={true} />
        </div>
      </div>
    </section>
  )
}

// ─── Services preview ────────────────────────────────────────────────────────

function ServicesPreview({
  s,
  state,
}: {
  s: AppSettings['homeServices']
  state: ReturnType<typeof useAsync<{ services: Service[] }>>
}) {
  if (!s.visible) return null
  const items = state.data?.services.slice(0, 6) ?? []

  return (
    <section className="section-y bg-background">
      <div className="container-x">
        <SectionHeading eyebrow={s.eyebrow} title={s.title} subtitle={s.subtitle} />

        <div className="mt-12">
          {state.loading ? (
            <ServiceGridSkeleton count={6} />
          ) : state.error ? (
            <LoadError message={state.error} onRetry={state.retry} />
          ) : items.length === 0 ? (
            <EmptyState
              icon="Sparkles"
              title="No services published yet"
              description="Our service catalog is being prepared. Please check back soon."
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((service, i) => (
                <Reveal
                  key={service.id}
                  delay={i * 0.05}
                  className="group flex h-full flex-col rounded-2xl border bg-card p-6 transition-all hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon name={service.icon} className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-heading text-lg font-semibold">{service.title}</h3>
                  <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{service.shortDescription}</p>
                  <ul className="mt-4 space-y-2">
                    {service.features.slice(0, 3).map((feature) => (
                      <li key={feature} className="flex items-start gap-2 text-sm">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                        <span className="text-muted-foreground">{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto pt-5">
                    <button
                      type="button"
                      onClick={() => navigateTo('/services')}
                      className="-ml-2 inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-primary transition hover:bg-primary/10"
                      aria-label={`Learn more about ${service.title}`}
                    >
                      Learn more
                      <ArrowRight
                        className="h-4 w-4 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

// ─── About teaser ────────────────────────────────────────────────────────────

function AboutTeaser({ s }: { s: AppSettings['homeAbout'] }) {
  if (!s.visible) return null

  return (
    <section className="relative overflow-hidden border-y bg-muted/40">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-dots opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_25%,transparent_70%)]"
      />
      <div className="container-x relative grid items-center gap-12 py-16 sm:py-20 lg:grid-cols-2 lg:gap-16 lg:py-24">
        <Reveal className="relative isolate">
          <div
            aria-hidden="true"
            className="absolute -top-8 -right-8 -z-10 h-44 w-44 rounded-full bg-primary/15 blur-3xl"
          />
          <ImageOrThumb
            src={s.image}
            alt="Inside the Do Digitals studio"
            className="aspect-[4/3] w-full rounded-3xl border object-cover shadow-xl shadow-primary/10"
          />
        </Reveal>

        <div>
          <SectionHeading align="left" eyebrow={s.eyebrow} title={s.title} subtitle={s.subtitle} />
          <Reveal delay={0.1}>
            <ul className="mt-7 space-y-3.5">
              {s.points.map((point) => (
                <li key={point} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                  <span className="text-sm leading-relaxed text-muted-foreground sm:text-base">{point}</span>
                </li>
              ))}
            </ul>
            <Button className="mt-8 h-11 rounded-full px-6" onClick={() => navigateTo('/about')}>
              More about us
              <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
            </Button>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

// ─── Courses preview ─────────────────────────────────────────────────────────

function CoursesPreview({
  s,
  state,
}: {
  s: AppSettings['homeCourses']
  state: ReturnType<typeof useAsync<{ courses: CourseWithCategory[] }>>
}) {
  if (!s.visible) return null

  const all = state.data?.courses ?? []
  const featured = all.filter((c) => c.featured)
  const rest = all.filter((c) => !c.featured)
  const items = [...featured, ...rest].slice(0, 6)

  return (
    <section className="section-y bg-background">
      <div className="container-x">
        <SectionHeading eyebrow={s.eyebrow} title={s.title} subtitle={s.subtitle} />

        <div className="mt-12">
          {state.loading ? (
            <CourseGridSkeleton count={6} />
          ) : state.error ? (
            <LoadError message={state.error} onRetry={state.retry} />
          ) : items.length === 0 ? (
            <EmptyState
              icon="GraduationCap"
              title="No courses published yet"
              description="Our first cohort of courses is launching soon. Stay tuned."
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((course, i) => (
                <CourseCard key={course.id} course={course} delay={i * 0.05} />
              ))}
            </div>
          )}
        </div>

        {!state.loading && !state.error && all.length > 0 ? (
          <Reveal className="mt-10 text-center">
            <Button variant="outline" className="h-11 rounded-full px-7" onClick={() => navigateTo('/courses')}>
              Browse all courses
              <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
            </Button>
          </Reveal>
        ) : null}
      </div>
    </section>
  )
}

// ─── AI Automation teaser ─────────────────────────────────────────────────────

function AiTeaser({ s, items }: { s: AppSettings['homeAi']; items: AiAutomationItem[] }) {
  if (!s?.visible) return null
  return (
    <section className="section-y bg-muted/40">
      <div className="container-x">
        <SectionHeading eyebrow={s.eyebrow} title={s.title} subtitle={s.subtitle} />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.slice(0, 5).map((item, i) => (
            <Reveal
              key={item.id}
              delay={i * 0.05}
              className="group flex items-start gap-3.5 rounded-2xl border bg-card p-5 transition-all hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon name={item.icon} className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold">{item.title}</span>
                <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{item.tagline}</span>
              </span>
            </Reveal>
          ))}
          <Reveal
            delay={0.25}
            className="relative isolate flex flex-col items-start justify-center gap-4 overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/20 via-primary/10 to-transparent p-6"
          >
            <div aria-hidden="true" className="absolute -right-10 -top-10 -z-10 h-32 w-32 rounded-full bg-primary/20 blur-2xl" />
            <p className="font-heading text-lg font-bold tracking-tight">Ready to automate?</p>
            <p className="text-sm text-muted-foreground">Get a free automation blueprint for your business in one call.</p>
            <Button
              className="mt-auto h-10 rounded-full px-5"
              onClick={() => navigateTo('/ai-automation')}
            >
              Explore AI Automation
              <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
            </Button>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

function SoftwarePreview({
  s,
  state,
}: {
  s: AppSettings['homeSoftware']
  state: ReturnType<typeof useAsync<{ software: SoftwareWithCategory[] }>>
}) {
  if (!s.visible) return null

  const all = state.data?.software ?? []
  const featured = all.filter((p) => p.featured)
  const rest = all.filter((p) => !p.featured)
  const items = [...featured, ...rest].slice(0, 3)

  return (
    <section className="section-y bg-background">
      <div className="container-x">
        <SectionHeading eyebrow={s.eyebrow} title={s.title} subtitle={s.subtitle} />

        <div className="mt-12">
          {state.loading ? (
            <CourseGridSkeleton count={3} />
          ) : state.error ? (
            <LoadError message={state.error} onRetry={state.retry} />
          ) : items.length === 0 ? (
            <EmptyState
              icon="Package"
              title="The software store is opening soon"
              description="We are packaging our tools, templates and kits right now. Check back shortly."
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((software, i) => (
                <SoftwareCard key={software.id} software={software} delay={i * 0.05} />
              ))}
            </div>
          )}
        </div>

        {!state.loading && !state.error && all.length > 0 ? (
          <Reveal className="mt-10 text-center">
            <Button variant="outline" className="h-11 rounded-full px-7" onClick={() => navigateTo('/software')}>
              Visit the Software Store
              <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
            </Button>
          </Reveal>
        ) : null}
      </div>
    </section>
  )
}

// ─── Why us ──────────────────────────────────────────────────────────────────

function WhyUs({ s }: { s: AppSettings['homeWhy'] }) {
  if (!s.visible) return null

  return (
    <section className="relative overflow-hidden border-y bg-muted/40">
      <div className="container-x section-y relative">
        <SectionHeading eyebrow={s.eyebrow} title={s.title} subtitle={s.subtitle} />

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {s.items.map((item, i) => (
            <Reveal
              key={item.id}
              delay={i * 0.05}
              className="group rounded-2xl border bg-card p-6 transition-all hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon name={item.icon} className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-heading text-lg font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

// ─── Testimonials ────────────────────────────────────────────────────────────

function TestimonialsSection({
  s,
  state,
}: {
  s: AppSettings['homeTestimonials']
  state: ReturnType<typeof useAsync<{ testimonials: Testimonial[] }>>
}) {
  if (!s.visible) return null
  const items = state.data?.testimonials ?? []

  return (
    <section className="section-y bg-background">
      <div className="container-x">
        <SectionHeading eyebrow={s.eyebrow} title={s.title} subtitle={s.subtitle} />

        <div className="mt-12">
          {state.loading ? (
            <TestimonialGridSkeleton count={3} />
          ) : state.error ? (
            <LoadError message={state.error} onRetry={state.retry} />
          ) : items.length === 0 ? (
            <EmptyState
              icon="Star"
              title="No testimonials yet"
              description="We are collecting stories from our clients and students. Check back soon."
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((t, i) => (
                <Reveal
                  key={t.id}
                  delay={i * 0.05}
                  className="flex h-full flex-col rounded-2xl border bg-card p-6 transition-all hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10"
                >
                  <Stars rating={t.rating} />
                  <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-muted-foreground">
                    &ldquo;{t.quote}&rdquo;
                  </blockquote>
                  <div className="mt-5 flex items-center gap-3 border-t pt-5">
                    {t.avatar ? (
                      <img
                        src={t.avatar}
                        alt={t.name}
                        loading="lazy"
                        className="h-10 w-10 rounded-full border object-cover"
                      />
                    ) : (
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 font-heading text-sm font-bold text-primary">
                        {t.name.charAt(0).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{t.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {t.role}
                        {t.company ? ` · ${t.company}` : ''}
                      </p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

// ─── FAQ ─────────────────────────────────────────────────────────────────────

function FaqSection({
  s,
  state,
}: {
  s: AppSettings['homeFaq']
  state: ReturnType<typeof useAsync<{ faqs: Faq[] }>>
}) {
  if (!s.visible) return null
  const items = state.data?.faqs ?? []

  return (
    <section className="border-y bg-muted/40">
      <div className="container-x section-y">
        <SectionHeading eyebrow={s.eyebrow} title={s.title} subtitle={s.subtitle} />

        <div className="mt-12">
          {state.loading ? (
            <RowsSkeleton rows={4} className="mx-auto max-w-3xl" />
          ) : state.error ? (
            <LoadError message={state.error} onRetry={state.retry} />
          ) : items.length === 0 ? (
            <EmptyState
              icon="Sparkles"
              title="No questions yet"
              description="Have a question? Reach out via the contact page — we reply within one business day."
              action={
                <Button variant="outline" className="rounded-full" onClick={() => navigateTo('/contact')}>
                  Contact us
                </Button>
              }
            />
          ) : (
            <Reveal className="mx-auto max-w-3xl rounded-2xl border bg-card px-6 py-2 shadow-sm">
              <Accordion type="single" collapsible className="w-full">
                {items.map((faq) => (
                  <AccordionItem key={faq.id} value={faq.id}>
                    <AccordionTrigger className="text-left text-base font-medium hover:no-underline">
                      {faq.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </Reveal>
          )}
        </div>
      </div>
    </section>
  )
}

// ─── CTA band ────────────────────────────────────────────────────────────────

function CtaBand({ cta }: { cta: AppSettings['homeCta'] }) {
  if (!cta.visible) return null

  return (
    <section className="section-y bg-background">
      <div className="container-x">
        <Reveal className="relative isolate overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/20 via-primary/10 to-transparent p-8 text-center shadow-lg shadow-primary/10 sm:p-14">
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-dots opacity-50 [mask-image:radial-gradient(ellipse_at_center,black_25%,transparent_70%)]"
          />
          <div
            aria-hidden="true"
            className="absolute -top-20 left-1/2 -z-10 h-56 w-[30rem] -translate-x-1/2 rounded-full bg-primary/20 blur-3xl"
          />
          <h2 className="mx-auto max-w-2xl font-heading text-3xl font-bold tracking-tight sm:text-4xl">
            {cta.title}
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">{cta.subtitle}</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" className="h-11 rounded-full px-7" onClick={() => navigateTo(cta.primaryCta.href)}>
              {cta.primaryCta.label}
              <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
            </Button>
            {cta.secondaryCta ? (
              <Button
                size="lg"
                variant="outline"
                className="h-11 rounded-full bg-background/70 px-7"
                onClick={() => navigateTo(cta.secondaryCta!.href)}
              >
                {cta.secondaryCta.label}
              </Button>
            ) : null}
          </div>
        </Reveal>
      </div>
    </section>
  )
}
