'use client'

import { Facebook, Instagram, Linkedin, Mail, MapPin, Phone, Youtube } from 'lucide-react'
import { navigateTo } from '@/hooks/use-hash-route'
import { useSettings } from '@/lib/client/settings'
import { useSession } from '@/lib/client/session'
import { Logo } from './logo'

const SOCIAL_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  facebook: Facebook,
  instagram: Instagram,
  youtube: Youtube,
  linkedin: Linkedin,
  twitter: Facebook,
  whatsapp: Phone,
}

export function Footer() {
  const { settings } = useSettings()
  const { user } = useSession()
  const { branding, footer, contact, nav, social } = settings

  const go = (href: string) => navigateTo(href)

  const socials = (social ?? []).filter((s) => s.visible)

  return (
    <footer className="mt-auto border-t bg-muted/40">
      <div className="container-x grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-4">
        {/* Brand */}
        <div className="space-y-4">
          <Logo onClick={() => go('/')} />
          <p className="text-sm leading-relaxed text-muted-foreground">{footer?.about}</p>
          {socials.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {socials.map((s) => {
                const IconCmp = SOCIAL_ICONS[s.platform.toLowerCase()] ?? Mail
                return (
                  <a
                    key={s.id}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.platform}
                    className="flex h-9 w-9 items-center justify-center rounded-full border bg-background text-muted-foreground transition hover:border-primary hover:text-primary"
                  >
                    <IconCmp className="h-4 w-4" />
                  </a>
                )
              })}
            </div>
          ) : null}
        </div>

        {/* Quick links */}
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground/80">Quick Links</h3>
          <ul className="mt-4 space-y-2.5">
            {(nav?.links ?? [])
              .filter((l) => l.visible)
              .map((l) => (
                <li key={l.id}>
                  <button type="button" onClick={() => go(l.href)} className="text-sm text-muted-foreground transition hover:text-primary">
                    {l.label}
                  </button>
                </li>
              ))}
            <li>
              <button type="button" onClick={() => go(user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/login')} className="text-sm text-muted-foreground transition hover:text-primary">
                {user?.role === 'admin' ? 'Admin Panel' : 'My Dashboard'}
              </button>
            </li>
          </ul>
        </div>

        {/* Services links */}
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground/80">Contact</h3>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            <li className="flex items-start gap-2.5">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <a href={`mailto:${contact?.email}`} className="break-all transition hover:text-primary">
                {contact?.email}
              </a>
            </li>
            <li className="flex items-start gap-2.5">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <a href={`tel:${contact?.phone}`} className="transition hover:text-primary">
                {contact?.phone}
              </a>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>{contact?.address}</span>
            </li>
          </ul>
        </div>

        {/* Hours / info */}
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground/80">Business Hours</h3>
          <p className="mt-4 text-sm text-muted-foreground">{contact?.hours}</p>
          <div className="mt-5 rounded-xl border bg-background/60 p-4">
            <p className="font-heading text-sm font-semibold text-primary">{branding?.tagline}</p>
            <p className="mt-1 text-xs text-muted-foreground">{footer?.bottomNote}</p>
          </div>
        </div>
      </div>

      <div className="border-t">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-5 text-xs text-muted-foreground sm:flex-row">
          <p>
            © {new Date().getFullYear()} {footer?.copyright}
          </p>
          <p className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            {branding?.siteName}
          </p>
        </div>
      </div>
    </footer>
  )
}
