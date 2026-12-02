'use client'

import { useState } from 'react'
import {
  Clock,
  Facebook,
  Instagram,
  Linkedin,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  Share2,
  Twitter,
  Youtube,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { api } from '@/lib/client/api'
import { useSettings } from '@/lib/client/settings'
import type { SocialLink } from '@/lib/types'
import { Reveal, apiErrorMessage } from './shared'

type FieldName = 'name' | 'email' | 'subject' | 'message'
type FormState = Record<FieldName, string>
type FormErrors = Partial<Record<FieldName, string>>

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const SOCIAL_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  facebook: Facebook,
  instagram: Instagram,
  youtube: Youtube,
  linkedin: Linkedin,
  twitter: Twitter,
  whatsapp: MessageCircle,
}

function waLink(raw: string): string {
  if (!raw) return ''
  if (/^https?:\/\//i.test(raw)) return raw
  const digits = raw.replace(/\D/g, '')
  return `https://wa.me/${digits}`
}

function telHref(raw: string): string {
  return `tel:${raw.replace(/[^\d+]/g, '')}`
}

export function ContactPage() {
  const { settings } = useSettings()
  const contact = settings.contact

  const [form, setForm] = useState<FormState>({ name: '', email: '', subject: '', message: '' })
  const [errors, setErrors] = useState<FormErrors>({})
  const [sending, setSending] = useState(false)

  const setField = (field: FieldName, value: string) => {
    setForm((f) => ({ ...f, [field]: value }))
    setErrors((e) => (e[field] ? { ...e, [field]: undefined } : e))
  }

  const validate = (): boolean => {
    const next: FormErrors = {}
    if (!form.name.trim()) next.name = 'Please enter your name.'
    if (!form.email.trim()) next.email = 'Please enter your email address.'
    else if (!EMAIL_RE.test(form.email.trim())) next.email = 'Please enter a valid email address.'
    if (!form.message.trim()) next.message = 'Please enter a message.'
    else if (form.message.trim().length < 10) next.message = 'Message must be at least 10 characters.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    setSending(true)
    try {
      await api.messages.send({
        name: form.name.trim(),
        email: form.email.trim(),
        subject: form.subject.trim() || undefined,
        message: form.message.trim(),
      })
      toast.success('Message sent — we will get back to you within one business day')
      setForm({ name: '', email: '', subject: '', message: '' })
      setErrors({})
    } catch (err) {
      toast.error(apiErrorMessage(err))
    } finally {
      setSending(false)
    }
  }

  const infoCards: {
    icon: React.ComponentType<{ className?: string }>
    label: string
    value: string
    href?: string
    external?: boolean
  }[] = [
    { icon: Mail, label: 'Email', value: contact.email, href: `mailto:${contact.email}` },
    { icon: Phone, label: 'Phone', value: contact.phone, href: telHref(contact.phone) },
    { icon: MessageCircle, label: 'WhatsApp', value: contact.whatsapp, href: waLink(contact.whatsapp), external: true },
    { icon: MapPin, label: 'Office', value: contact.address },
    { icon: Clock, label: 'Business hours', value: contact.hours },
  ]

  const socials = (settings.social ?? []).filter((s: SocialLink) => s.visible)

  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-0 h-72 w-96 rounded-full bg-primary/10 blur-3xl"
      />
      <div className="container-x relative grid gap-12 py-16 sm:py-20 lg:grid-cols-2 lg:gap-16">
        {/* ── Left: contact info ── */}
        <div>
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
              Contact
            </span>
            <h1 className="mt-4 font-heading text-4xl font-bold tracking-tight sm:text-5xl">Let&rsquo;s talk</h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {contact.intro}
            </p>
          </Reveal>

          <div className="mt-8 space-y-3">
            {infoCards.map((card, i) => (
              <Reveal key={card.label} delay={i * 0.05}>
                <div className="flex items-start gap-4 rounded-2xl border bg-card p-4 transition-all hover:border-primary/40 sm:p-5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <card.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {card.label}
                    </p>
                    {card.href ? (
                      <a
                        href={card.href}
                        target={card.external ? '_blank' : undefined}
                        rel={card.external ? 'noopener noreferrer' : undefined}
                        className="mt-1 block break-words text-sm font-medium transition hover:text-primary"
                      >
                        {card.value}
                      </a>
                    ) : (
                      <p className="mt-1 break-words text-sm font-medium">{card.value}</p>
                    )}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          {socials.length > 0 ? (
            <Reveal delay={0.2} className="mt-8">
              <p className="text-sm font-semibold">Follow us</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {socials.map((s) => {
                  const IconCmp = SOCIAL_ICONS[s.platform.toLowerCase()] ?? Share2
                  return (
                    <a
                      key={s.id}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${settings.branding.siteName} on ${s.platform}`}
                      className="flex h-11 w-11 items-center justify-center rounded-full border bg-card text-muted-foreground transition hover:border-primary hover:text-primary"
                    >
                      <IconCmp className="h-5 w-5" aria-hidden="true" />
                    </a>
                  )
                })}
              </div>
            </Reveal>
          ) : null}

          {contact.mapUrl ? (
            <Reveal delay={0.25} className="mt-8">
              <iframe
                src={contact.mapUrl}
                title="Do Digitals office location on the map"
                loading="lazy"
                className="h-64 w-full rounded-2xl border"
              />
            </Reveal>
          ) : null}
        </div>

        {/* ── Right: message form ── */}
        <Reveal delay={0.1}>
          <div className="rounded-2xl border bg-card p-6 shadow-lg shadow-primary/10 sm:p-8">
            <h2 className="font-heading text-2xl font-bold tracking-tight">Send us a message</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Fill in the form below and our team will reply within one business day.
            </p>

            <form onSubmit={submit} className="mt-6 space-y-5" noValidate>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Name" htmlFor="contact-name" error={errors.name}>
                  <Input
                    id="contact-name"
                    value={form.name}
                    onChange={(e) => setField('name', e.target.value)}
                    placeholder="Your full name"
                    autoComplete="name"
                    aria-invalid={!!errors.name}
                  />
                </Field>
                <Field label="Email" htmlFor="contact-email" error={errors.email}>
                  <Input
                    id="contact-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setField('email', e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    aria-invalid={!!errors.email}
                  />
                </Field>
              </div>

              <Field label="Subject" htmlFor="contact-subject" error={errors.subject} optional>
                <Input
                  id="contact-subject"
                  value={form.subject}
                  onChange={(e) => setField('subject', e.target.value)}
                  placeholder="What is this about?"
                  aria-invalid={!!errors.subject}
                />
              </Field>

              <Field label="Message" htmlFor="contact-message" error={errors.message}>
                <Textarea
                  id="contact-message"
                  value={form.message}
                  onChange={(e) => setField('message', e.target.value)}
                  placeholder="Tell us about your project or question (at least 10 characters)"
                  rows={6}
                  aria-invalid={!!errors.message}
                />
              </Field>

              <Button type="submit" size="lg" className="h-11 w-full rounded-full" disabled={sending}>
                {sending ? (
                  <>
                    <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" />
                    Sending...
                  </>
                ) : (
                  <>
                    Send message
                    <Send className="ml-1 h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </Button>
            </form>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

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
  children: React.ReactNode
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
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
