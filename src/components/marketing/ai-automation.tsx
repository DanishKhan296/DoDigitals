'use client'

import { useState, type ComponentType, type FormEvent, type ReactNode } from 'react'
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  Send,
  ShieldCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Icon } from '@/components/shared/icon'
import { api, ApiError } from '@/lib/client/api'
import { useSettings } from '@/lib/client/settings'
import type { AiAutomationItem, AiAutomationProcessStep } from '@/lib/types'
import { cn } from '@/lib/utils'
import { PageHero, Reveal } from './shared'

// ─── Constants ───────────────────────────────────────────────────────────────

const BUDGET_OPTIONS = ['Under $500', '$500 – $1,000', '$1,000 – $3,000', '$3,000+', 'Not sure yet']

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const FALLBACK_SERVICE: { slug: string; title: string } = {
  slug: 'general-ai-automation',
  title: 'General AI automation inquiry',
}

const REASSURANCE: { icon: ComponentType<{ className?: string }>; title: string; text: string }[] = [
  {
    icon: Check,
    title: 'Free consultation',
    text: 'A 30-minute discovery call to map your biggest automation opportunities.',
  },
  {
    icon: Clock,
    title: 'Response within 24 hours',
    text: 'A real reply from our team within one business day — never an endless auto-responder.',
  },
  {
    icon: ShieldCheck,
    title: 'No obligation',
    text: 'Clear recommendations and a fixed quote. Walk away at any time, no strings attached.',
  },
]

// ─── Page ────────────────────────────────────────────────────────────────────

export function AiAutomationPage() {
  const { settings } = useSettings()
  const ai = settings.aiAutomation
  const [dialogService, setDialogService] = useState<string | null>(null)

  const dialogItem = dialogService ? ai.items.find((item) => item.slug === dialogService) : undefined

  return (
    <>
      {ai.visible ? <PageHero eyebrow={ai.eyebrow} title={ai.title} subtitle={ai.subtitle} /> : null}

      {/* Services */}
      <section className="section-y bg-background">
        <div className="container-x">
          {ai.items.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground">
              Our automation offerings are being refreshed — check back soon or send us an inquiry below.
            </p>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {ai.items.map((item, i) => (
                <AutomationCard
                  key={item.id}
                  item={item}
                  featured={i === 0}
                  delay={i * 0.05}
                  onRequest={setDialogService}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <ProcessBand steps={ai.process} />

      <InquirySection items={ai.items} />

      {/* Quick inquiry dialog, opened from service cards */}
      <Dialog
        open={dialogService !== null}
        onOpenChange={(open) => {
          if (!open) setDialogService(null)
        }}
      >
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle>Request this service</DialogTitle>
            <DialogDescription>
              {dialogItem
                ? `Interested in ${dialogItem.title}? Share a few details and we will reply within one business day.`
                : 'Share a few details about your project and we will reply within one business day.'}
            </DialogDescription>
          </DialogHeader>
          {dialogService ? (
            <InquiryForm
              key={dialogService}
              items={ai.items}
              defaultService={dialogService}
              compact
              onSuccess={() => setDialogService(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  )
}

// ─── Service card ────────────────────────────────────────────────────────────

function AutomationCard({
  item,
  featured = false,
  delay,
  onRequest,
}: {
  item: AiAutomationItem
  featured?: boolean
  delay: number
  onRequest: (slug: string) => void
}) {
  return (
    <Reveal
      delay={delay}
      className={cn(
        'group flex h-full flex-col rounded-2xl border p-8 transition-all hover:shadow-lg',
        featured
          ? 'border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30'
          : 'bg-card hover:border-primary/40 hover:shadow-primary/10'
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div
          className={cn(
            'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl',
            featured ? 'bg-primary-foreground/15 text-primary-foreground' : 'bg-primary/10 text-primary'
          )}
        >
          <Icon name={item.icon} className="h-6 w-6" />
        </div>
        {featured ? (
          <span className="rounded-full border border-primary-foreground/30 bg-primary-foreground/10 px-3 py-1 text-xs font-semibold text-primary-foreground">
            Most requested
          </span>
        ) : null}
      </div>

      <h3 className="mt-5 font-heading text-xl font-bold tracking-tight">{item.title}</h3>
      <p className={cn('mt-2 text-sm leading-relaxed', featured ? 'text-primary-foreground/80' : 'text-muted-foreground')}>
        {item.tagline}
      </p>

      <ul className={cn('mt-6 space-y-2.5 border-t pt-6', featured ? 'border-primary-foreground/20' : 'border-border/60')}>
        {item.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2.5 text-sm">
            <Check
              className={cn('mt-0.5 h-4 w-4 shrink-0', featured ? 'text-primary-foreground' : 'text-primary')}
              aria-hidden="true"
            />
            <span className={featured ? 'text-primary-foreground/90' : 'text-muted-foreground'}>{feature}</span>
          </li>
        ))}
      </ul>

      <div className="mt-auto pt-6">
        <Button
          type="button"
          variant="outline"
          onClick={() => onRequest(item.slug)}
          aria-label={`Request ${item.title}`}
          className={cn(
            'min-h-11 w-full rounded-full font-medium',
            featured
              ? 'border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground hover:text-primary'
              : 'bg-background text-primary hover:bg-primary/10 hover:text-primary'
          )}
        >
          Request this service
          <ArrowRight className="ml-0.5 h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </Button>
      </div>
    </Reveal>
  )
}

// ─── Process band ────────────────────────────────────────────────────────────

function ProcessBand({ steps }: { steps: AiAutomationProcessStep[] }) {
  if (steps.length === 0) return null

  return (
    <section className="border-y bg-muted/40">
      <div className="container-x section-y">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
            Process
          </span>
          <h2 className="mt-4 font-heading text-3xl font-bold tracking-tight sm:text-4xl">How it works</h2>
          <p className="mt-3 text-base text-muted-foreground">
            A clear, transparent path from first call to a live automation — no surprises, no jargon.
          </p>
        </Reveal>

        <div className="relative mt-12 sm:mt-14">
          {steps.length === 3 ? (
            <div
              aria-hidden="true"
              className="absolute left-[16.67%] right-[16.67%] top-7 hidden h-px bg-border md:block"
            />
          ) : null}
          <div className="grid gap-10 md:grid-cols-3 md:gap-8">
            {steps.map((step, i) => (
              <Reveal key={step.id} delay={i * 0.05} className="relative text-center">
                <span className="relative z-10 mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border bg-card font-heading text-lg font-bold text-primary shadow-xs">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-5 font-heading text-lg font-bold tracking-tight">{step.title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

// ─── Inquiry section ─────────────────────────────────────────────────────────

function InquirySection({ items }: { items: AiAutomationItem[] }) {
  return (
    <section id="inquiry" className="section-y scroll-mt-24 bg-background">
      <div className="container-x">
        <Reveal className="relative isolate overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/20 via-primary/10 to-transparent p-6 shadow-lg shadow-primary/10 sm:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-0 -z-10 h-64 w-80 rounded-full bg-primary/20 blur-3xl"
          />
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
            {/* Left — pitch + reassurance */}
            <div className="flex flex-col justify-center">
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
                Get started
              </span>
              <h2 className="mt-4 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
                Request your free automation consultation
              </h2>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-muted-foreground">
                Tell us where your business loses time today and we will map the fastest route to an
                automation that pays for itself.
              </p>
              <ul className="mt-8 space-y-5">
                {REASSURANCE.map((point) => (
                  <li key={point.title} className="flex items-start gap-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <point.icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold">{point.title}</p>
                      <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{point.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right — form card */}
            <div className="rounded-2xl border bg-card p-6 shadow-lg shadow-primary/10 sm:p-8">
              <h3 className="font-heading text-2xl font-bold tracking-tight">Tell us about your project</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Fill in the form below and our team will reply within one business day.
              </p>
              <div className="mt-6">
                <InquiryForm items={items} />
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

// ─── Shared inquiry form (section + dialog) ──────────────────────────────────

interface InquiryFormValues {
  name: string
  email: string
  phone: string
  company: string
  service: string
  budget: string
  message: string
}

type FieldKey = 'name' | 'email' | 'service' | 'message'
type FieldErrors = Partial<Record<FieldKey, string>>

const EMPTY_VALUES: InquiryFormValues = {
  name: '',
  email: '',
  phone: '',
  company: '',
  service: '',
  budget: '',
  message: '',
}

function buildErrors(values: InquiryFormValues): FieldErrors {
  const errors: FieldErrors = {}
  if (values.name.trim().length < 2) errors.name = 'Please enter your full name (at least 2 characters).'
  if (!EMAIL_RE.test(values.email.trim())) errors.email = 'Please enter a valid email address.'
  if (!values.service) errors.service = 'Please select the service you are interested in.'
  if (values.message.trim().length < 10) errors.message = 'Please describe your project in at least 10 characters.'
  return errors
}

function InquiryForm({
  items,
  defaultService,
  compact = false,
  onSuccess,
}: {
  items: AiAutomationItem[]
  defaultService?: string
  compact?: boolean
  onSuccess?: () => void
}) {
  const [values, setValues] = useState<InquiryFormValues>(() => ({
    ...EMPTY_VALUES,
    service: defaultService ?? '',
  }))
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const idPrefix = compact ? 'dlg' : 'inq'

  const serviceOptions: { slug: string; title: string }[] =
    items.length > 0 ? items.map((item) => ({ slug: item.slug, title: item.title })) : [FALLBACK_SERVICE]

  const setField = (key: keyof InquiryFormValues, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }))
    if (key === 'name' || key === 'email' || key === 'service' || key === 'message') {
      setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev))
    }
  }

  const reset = () => {
    setValues({ ...EMPTY_VALUES, service: defaultService ?? '' })
    setErrors({})
    setSubmitted(false)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next = buildErrors(values)
    setErrors(next)
    const firstProblem = next.name ?? next.email ?? next.service ?? next.message
    if (firstProblem) {
      toast.error(firstProblem)
      return
    }
    setSubmitting(true)
    try {
      const serviceLabel = serviceOptions.find((option) => option.slug === values.service)?.title
      await api.aiInquiries.submit({
        name: values.name.trim(),
        email: values.email.trim(),
        phone: values.phone.trim() || undefined,
        company: compact ? undefined : values.company.trim() || undefined,
        service: values.service,
        serviceLabel: serviceLabel || values.service,
        budget: values.budget.trim() || undefined,
        message: values.message.trim(),
      })
      toast.success('Inquiry sent — we will reply within one business day.')
      setSubmitted(true)
      setValues({ ...EMPTY_VALUES, service: defaultService ?? '' })
      setErrors({})
      onSuccess?.()
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to send inquiry')
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return <SuccessPanel onReset={reset} />
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name" htmlFor={`${idPrefix}-name`} error={errors.name}>
          <Input
            id={`${idPrefix}-name`}
            value={values.name}
            onChange={(e) => setField('name', e.target.value)}
            placeholder="Your full name"
            autoComplete="name"
            aria-invalid={!!errors.name}
            className="min-h-11"
          />
        </Field>
        <Field label="Work email" htmlFor={`${idPrefix}-email`} error={errors.email}>
          <Input
            id={`${idPrefix}-email`}
            type="email"
            value={values.email}
            onChange={(e) => setField('email', e.target.value)}
            placeholder="you@company.com"
            autoComplete="email"
            aria-invalid={!!errors.email}
            className="min-h-11"
          />
        </Field>
      </div>

      <div className={cn('grid gap-5', !compact && 'sm:grid-cols-2')}>
        <Field label="Phone / WhatsApp" htmlFor={`${idPrefix}-phone`} optional>
          <Input
            id={`${idPrefix}-phone`}
            type="tel"
            value={values.phone}
            onChange={(e) => setField('phone', e.target.value)}
            placeholder="+92 300 1234567"
            autoComplete="tel"
            className="min-h-11"
          />
        </Field>
        {!compact ? (
          <Field label="Company" htmlFor={`${idPrefix}-company`} optional>
            <Input
              id={`${idPrefix}-company`}
              value={values.company}
              onChange={(e) => setField('company', e.target.value)}
              placeholder="Company name"
              autoComplete="organization"
              className="min-h-11"
            />
          </Field>
        ) : null}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Service of interest" htmlFor={`${idPrefix}-service`} error={errors.service}>
          <Select value={values.service} onValueChange={(value) => setField('service', value)}>
            <SelectTrigger
              id={`${idPrefix}-service`}
              className="min-h-11 w-full"
              aria-invalid={!!errors.service}
            >
              <SelectValue placeholder="Select a service" />
            </SelectTrigger>
            <SelectContent>
              {serviceOptions.map((option) => (
                <SelectItem key={option.slug} value={option.slug}>
                  {option.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Budget" htmlFor={`${idPrefix}-budget`} optional>
          <Select value={values.budget} onValueChange={(value) => setField('budget', value)}>
            <SelectTrigger id={`${idPrefix}-budget`} className="min-h-11 w-full">
              <SelectValue placeholder="Select a budget" />
            </SelectTrigger>
            <SelectContent>
              {BUDGET_OPTIONS.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <Field label="Project details" htmlFor={`${idPrefix}-message`} error={errors.message}>
        <Textarea
          id={`${idPrefix}-message`}
          value={values.message}
          onChange={(e) => setField('message', e.target.value)}
          rows={compact ? 4 : 5}
          placeholder="Tell us what you would like to automate — goals, current tools, timeline (at least 10 characters)"
          aria-invalid={!!errors.message}
        />
      </Field>

      <Button type="submit" size="lg" disabled={submitting} className="h-11 w-full rounded-full sm:w-auto">
        {submitting ? (
          <>
            <Loader2 className="animate-spin" aria-hidden="true" />
            Sending...
          </>
        ) : (
          <>
            Send inquiry
            <Send aria-hidden="true" />
          </>
        )}
      </Button>
    </form>
  )
}

function SuccessPanel({ onReset }: { onReset: () => void }) {
  return (
    <div className="flex flex-col items-center py-8 text-center" role="status">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
        <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
      </span>
      <h3 className="mt-5 font-heading text-2xl font-bold tracking-tight">Request received!</h3>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
        Thank you for reaching out. Our automation team will review your inquiry and reply within one
        business day.
      </p>
      <Button type="button" variant="ghost" onClick={onReset} className="mt-6 min-h-11 rounded-full px-6">
        Send another inquiry
      </Button>
    </div>
  )
}

// ─── Field wrapper ───────────────────────────────────────────────────────────

function Field({
  label,
  htmlFor,
  error,
  optional,
  children,
}: {
  label: string
  htmlFor: string
  error?: string
  optional?: boolean
  children: ReactNode
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={htmlFor}>{label}</Label>
        {optional ? <span className="text-xs text-muted-foreground">Optional</span> : null}
      </div>
      {children}
      {error ? (
        <p className="text-xs font-medium text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
