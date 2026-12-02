'use client'

// Site settings hub: tabbed CMS editors for branding, theme, SEO, nav, social,
// home sections, pages, contact, footer and payments configuration.

import { useState, type ReactNode } from 'react'
import { Check, Loader2, Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import { useSettings } from '@/lib/client/settings'
import type {
  AppSettings,
  CtaConfig,
  FeatureItem,
  NavLink,
  SectionSettings,
  SocialLink,
  StatItem,
  TeamItem,
  ValueItem,
} from '@/lib/types'
import { AdminHeader, Field, SwitchField, TextListEditor, uid, toastError } from './bits'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { MediaPicker } from '@/components/shared/media-picker'
import { Icon } from '@/components/shared/icon'
import { cn } from '@/lib/utils'

// ─── Reusable section card ───────────────────────────────────────────────────

function SettingsSection({
  title,
  description,
  children,
  onSave,
  saving,
}: {
  title: string
  description?: string
  children: ReactNode
  onSave: () => void | Promise<void>
  saving: boolean
}) {
  return (
    <Card className="rounded-2xl border bg-card">
      <CardHeader className="pb-4">
        <CardTitle className="font-heading text-lg font-bold tracking-tight">{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent className="space-y-5">{children}</CardContent>
      <CardFooter className="justify-end border-t pt-4">
        <Button className="rounded-full" onClick={() => void onSave()} disabled={saving}>
          {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Check className="mr-1 h-4 w-4" />}
          Save changes
        </Button>
      </CardFooter>
    </Card>
  )
}

function useSaveSection() {
  const { update } = useSettings()
  return async (key: string, value: unknown) => {
    try {
      await update([{ key, value }])
      toast.success('Settings saved — live site updated')
    } catch (err) {
      toastError(err, 'Failed to save settings')
    }
  }
}

function CtaFields({
  label,
  value,
  onChange,
}: {
  label: string
  value: CtaConfig
  onChange: (cta: CtaConfig) => void
}) {
  return (
    <div className="rounded-xl border p-3">
      <p className="mb-2 text-sm font-medium">{label}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Label">
          <Input value={value.label} onChange={(e) => onChange({ ...value, label: e.target.value })} />
        </Field>
        <Field label="Link" hint="Use hash paths like /courses or /contact.">
          <Input value={value.href} onChange={(e) => onChange({ ...value, href: e.target.value })} />
        </Field>
      </div>
    </div>
  )
}

// ─── Branding ────────────────────────────────────────────────────────────────

function BrandingSection() {
  const { settings } = useSettings()
  const save = useSaveSection()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<AppSettings['branding']>(settings.branding)

  return (
    <SettingsSection
      title="Branding"
      description="Site name, tagline and logos used across the header, footer and browser tab."
      saving={saving}
      onSave={async () => {
        setSaving(true)
        await save('branding', form)
        setSaving(false)
      }}
    >
      <Field label="Site name">
        <Input value={form.siteName} onChange={(e) => setForm((f) => ({ ...f, siteName: e.target.value }))} />
      </Field>
      <Field label="Tagline">
        <Input value={form.tagline} onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))} />
      </Field>
      <Field label="Light logo" hint="Used on light backgrounds.">
        <div className="space-y-2">
          <Input
            value={form.logoLight}
            onChange={(e) => setForm((f) => ({ ...f, logoLight: e.target.value }))}
            placeholder="/logo-light.svg or https://..."
          />
          <MediaPicker value={form.logoLight} onChange={(logoLight) => setForm((f) => ({ ...f, logoLight }))} label="Pick from library" folder="branding" />
        </div>
      </Field>
      <Field label="Dark logo" hint="Used on dark backgrounds and in dark mode.">
        <div className="space-y-2">
          <Input
            value={form.logoDark}
            onChange={(e) => setForm((f) => ({ ...f, logoDark: e.target.value }))}
            placeholder="/logo-dark.svg or https://..."
          />
          <MediaPicker value={form.logoDark} onChange={(logoDark) => setForm((f) => ({ ...f, logoDark }))} label="Pick from library" folder="branding" />
        </div>
      </Field>
      <Field label="Favicon">
        <div className="space-y-2">
          <Input
            value={form.favicon}
            onChange={(e) => setForm((f) => ({ ...f, favicon: e.target.value }))}
            placeholder="/favicon.svg or https://..."
          />
          <MediaPicker value={form.favicon} onChange={(favicon) => setForm((f) => ({ ...f, favicon }))} label="Pick from library" folder="branding" />
        </div>
      </Field>
    </SettingsSection>
  )
}

// ─── Appearance / theme ──────────────────────────────────────────────────────

const PRIMARY_PRESETS = ['#0d9488', '#059669', '#e11d48', '#ea580c', '#7c3aed', '#334155']

function ThemeSection() {
  const { settings } = useSettings()
  const save = useSaveSection()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<AppSettings['theme']>(settings.theme)

  const hexValid = /^#[0-9a-fA-F]{6}$/.test(form.primary)

  return (
    <SettingsSection
      title="Appearance"
      description="Primary accent color, corner radius and heading font for the whole site."
      saving={saving}
      onSave={async () => {
        if (!hexValid) {
          toast.error('Enter a valid hex color like #0d9488')
          return
        }
        setSaving(true)
        await save('theme', form)
        setSaving(false)
      }}
    >
      <Field label="Primary color" hint="Pick a preset or type any hex value.">
        <div className="flex flex-wrap items-center gap-2">
          {PRIMARY_PRESETS.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={`Use ${color}`}
              onClick={() => setForm((f) => ({ ...f, primary: color }))}
              className={cn(
                'h-9 w-9 rounded-full border-2 transition',
                form.primary.toLowerCase() === color ? 'border-foreground ring-2 ring-primary/40' : 'border-transparent hover:scale-105'
              )}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
        <Input
          value={form.primary}
          onChange={(e) => setForm((f) => ({ ...f, primary: e.target.value }))}
          className={cn('mt-2 max-w-40 font-mono', form.primary && !hexValid && 'border-red-400 focus-visible:ring-red-400')}
          placeholder="#0d9488"
        />
        {form.primary && !hexValid ? <p className="text-xs text-red-600">Use a 6-digit hex color, e.g. #0d9488.</p> : null}
      </Field>

      <Field label={`Corner radius — ${form.radius} rem`}>
        <Slider
          min={0.25}
          max={1.5}
          step={0.05}
          value={[form.radius]}
          onValueChange={(v) => setForm((f) => ({ ...f, radius: v[0] ?? f.radius }))}
        />
      </Field>

      <Field label="Heading font">
        <Select value={form.fontHeading} onValueChange={(fontHeading) => setForm((f) => ({ ...f, fontHeading }))}>
          <SelectTrigger className="max-w-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="space">Space Grotesk</SelectItem>
            <SelectItem value="inter">Inter</SelectItem>
          </SelectContent>
        </Select>
      </Field>
    </SettingsSection>
  )
}

// ─── SEO ─────────────────────────────────────────────────────────────────────

function SeoSection() {
  const { settings } = useSettings()
  const save = useSaveSection()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<AppSettings['seo']>(settings.seo)

  return (
    <SettingsSection
      title="SEO"
      description="Default page title, meta description, keywords and social share image."
      saving={saving}
      onSave={async () => {
        setSaving(true)
        await save('seo', form)
        setSaving(false)
      }}
    >
      <Field label="Title">
        <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
      </Field>
      <Field label="Description">
        <Textarea rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
      </Field>
      <Field label="Keywords" hint="Comma separated.">
        <Input value={form.keywords} onChange={(e) => setForm((f) => ({ ...f, keywords: e.target.value }))} />
      </Field>
      <Field label="Social share image (og:image)">
        <MediaPicker value={form.ogImage} onChange={(ogImage) => setForm((f) => ({ ...f, ogImage }))} label="Pick image" folder="seo" />
      </Field>
    </SettingsSection>
  )
}

// ─── Navigation ──────────────────────────────────────────────────────────────

function NavSection() {
  const { settings } = useSettings()
  const save = useSaveSection()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<AppSettings['nav']>(settings.nav)

  return (
    <SettingsSection
      title="Navigation"
      description="Header menu links and the call-to-action button."
      saving={saving}
      onSave={async () => {
        setSaving(true)
        await save('nav', { ...form, links: form.links.filter((l) => l.label.trim() && l.href.trim()) })
        setSaving(false)
      }}
    >
      <SwitchField
        label="Show navbar"
        description="Hide to display a minimal header."
        checked={form.visible}
        onChange={(visible) => setForm((f) => ({ ...f, visible }))}
      />

      <div className="space-y-2">
        <p className="text-sm font-medium">Menu links</p>
        {form.links.map((link, i) => (
          <div key={link.id} className="flex items-center gap-2 rounded-xl border p-2">
            <Input
              value={link.label}
              placeholder="Label"
              className="h-9 w-28 sm:w-36"
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  links: f.links.map((l, idx) => (idx === i ? { ...l, label: e.target.value } : l)),
                }))
              }
            />
            <Input
              value={link.href}
              placeholder="/courses"
              className="h-9 flex-1"
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  links: f.links.map((l, idx) => (idx === i ? { ...l, href: e.target.value } : l)),
                }))
              }
            />
            <label className="flex shrink-0 items-center gap-1.5 px-1 text-xs text-muted-foreground">
              <Switch
                checked={link.visible}
                onCheckedChange={(visible) =>
                  setForm((f) => ({
                    ...f,
                    links: f.links.map((l, idx) => (idx === i ? { ...l, visible } : l)),
                  }))
                }
                aria-label={`Show ${link.label}`}
              />
              Show
            </label>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9 shrink-0 rounded-full text-muted-foreground hover:text-red-600"
              onClick={() => setForm((f) => ({ ...f, links: f.links.filter((_, idx) => idx !== i) }))}
              aria-label="Remove link"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={() =>
            setForm((f) => ({ ...f, links: [...f.links, { id: uid('n'), label: '', href: '/', visible: true } as NavLink] }))
          }
        >
          <Plus className="mr-1 h-4 w-4" /> Add link
        </Button>
      </div>

      <CtaFields label="Header CTA button" value={form.cta} onChange={(cta) => setForm((f) => ({ ...f, cta }))} />
    </SettingsSection>
  )
}

// ─── Social ──────────────────────────────────────────────────────────────────

const SOCIAL_PLATFORMS = ['facebook', 'instagram', 'youtube', 'linkedin', 'twitter', 'whatsapp'] as const

function SocialSection() {
  const { settings } = useSettings()
  const save = useSaveSection()
  const [saving, setSaving] = useState(false)
  const [rows, setRows] = useState<SocialLink[]>(settings.social)

  return (
    <SettingsSection
      title="Social links"
      description="Shown in the footer and contact page. Hide any platform you don't use."
      saving={saving}
      onSave={async () => {
        setSaving(true)
        await save('social', rows.filter((r) => r.url.trim()))
        setSaving(false)
      }}
    >
      <div className="space-y-2">
        {rows.map((row, i) => (
          <div key={row.id} className="flex items-center gap-2 rounded-xl border p-2">
            <Select
              value={row.platform}
              onValueChange={(platform) =>
                setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, platform } : r)))
              }
            >
              <SelectTrigger className="h-9 w-32 shrink-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SOCIAL_PLATFORMS.map((p) => (
                  <SelectItem key={p} value={p}>
                    <span className="capitalize">{p}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              value={row.url}
              placeholder="https://..."
              className="h-9 flex-1"
              onChange={(e) => setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, url: e.target.value } : r)))}
            />
            <label className="flex shrink-0 items-center gap-1.5 px-1 text-xs text-muted-foreground">
              <Switch
                checked={row.visible}
                onCheckedChange={(visible) =>
                  setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, visible } : r)))
                }
                aria-label={`Show ${row.platform}`}
              />
              Show
            </label>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9 shrink-0 rounded-full text-muted-foreground hover:text-red-600"
              onClick={() => setRows((prev) => prev.filter((_, idx) => idx !== i))}
              aria-label="Remove social link"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={() => setRows((prev) => [...prev, { id: uid('s'), platform: 'facebook', url: '', visible: true }])}
        >
          <Plus className="mr-1 h-4 w-4" /> Add social link
        </Button>
      </div>
    </SettingsSection>
  )
}

// ─── Hero ────────────────────────────────────────────────────────────────────

function HeroSection() {
  const { settings } = useSettings()
  const save = useSaveSection()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<AppSettings['hero']>(settings.hero)

  return (
    <SettingsSection
      title="Hero section"
      description="The first thing visitors see: headline, CTAs, image and stats."
      saving={saving}
      onSave={async () => {
        setSaving(true)
        await save('hero', form)
        setSaving(false)
      }}
    >
      <SwitchField label="Section visible" checked={form.visible} onChange={(visible) => setForm((f) => ({ ...f, visible }))} />
      <Field label="Badge">
        <Input value={form.badge} onChange={(e) => setForm((f) => ({ ...f, badge: e.target.value }))} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title">
          <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
        </Field>
        <Field label="Highlighted word" hint="Rendered in the accent color.">
          <Input value={form.highlight} onChange={(e) => setForm((f) => ({ ...f, highlight: e.target.value }))} />
        </Field>
      </div>
      <Field label="Subtitle">
        <Textarea rows={3} value={form.subtitle} onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))} />
      </Field>
      <CtaFields label="Primary button" value={form.primaryCta} onChange={(primaryCta) => setForm((f) => ({ ...f, primaryCta }))} />
      <CtaFields label="Secondary button" value={form.secondaryCta} onChange={(secondaryCta) => setForm((f) => ({ ...f, secondaryCta }))} />
      <Field label="Hero image">
        <MediaPicker value={form.image} onChange={(image) => setForm((f) => ({ ...f, image }))} label="Pick image" folder="hero" />
      </Field>

      <div className="space-y-2">
        <p className="text-sm font-medium">Stats</p>
        {form.stats.map((stat, i) => (
          <div key={stat.id} className="flex items-center gap-2 rounded-xl border p-2">
            <Input
              value={stat.value}
              placeholder="250+"
              className="h-9 w-24 shrink-0"
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  stats: f.stats.map((s, idx) => (idx === i ? { ...s, value: e.target.value } : s)),
                }))
              }
            />
            <Input
              value={stat.label}
              placeholder="Projects Delivered"
              className="h-9 flex-1"
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  stats: f.stats.map((s, idx) => (idx === i ? { ...s, label: e.target.value } : s)),
                }))
              }
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9 shrink-0 rounded-full text-muted-foreground hover:text-red-600"
              onClick={() => setForm((f) => ({ ...f, stats: f.stats.filter((_, idx) => idx !== i) }))}
              aria-label="Remove stat"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={() =>
            setForm((f) => ({ ...f, stats: [...f.stats, { id: uid('st'), value: '', label: '' } as StatItem] }))
          }
        >
          <Plus className="mr-1 h-4 w-4" /> Add stat
        </Button>
      </div>
    </SettingsSection>
  )
}

// ─── Marquee ─────────────────────────────────────────────────────────────────

function MarqueeSection() {
  const { settings } = useSettings()
  const save = useSaveSection()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<AppSettings['marquee']>(settings.marquee)

  return (
    <SettingsSection
      title="Skills marquee"
      description="The scrolling strip of skills under the hero. One item per line."
      saving={saving}
      onSave={async () => {
        setSaving(true)
        await save('marquee', form)
        setSaving(false)
      }}
    >
      <SwitchField label="Section visible" checked={form.visible} onChange={(visible) => setForm((f) => ({ ...f, visible }))} />
      <Field label="Items" hint="One item per line.">
        <Textarea
          rows={6}
          value={form.items.join('\n')}
          onChange={(e) => setForm((f) => ({ ...f, items: e.target.value.split('\n') }))}
        />
      </Field>
    </SettingsSection>
  )
}

// ─── Generic section meta (eyebrow / title / subtitle / visible) ─────────────

type MetaKey =
  | 'homeServices'
  | 'homeCourses'
  | 'homeSoftware'
  | 'homeTestimonials'
  | 'homeFaq'
  | 'servicesPage'
  | 'coursesPage'
  | 'softwarePage'

function SectionMetaEditor({
  sectionKey,
  cardTitle,
  cardDescription,
}: {
  sectionKey: MetaKey
  cardTitle: string
  cardDescription?: string
}) {
  const { settings } = useSettings()
  const save = useSaveSection()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<SectionSettings>(settings[sectionKey])

  return (
    <SettingsSection title={cardTitle} description={cardDescription} saving={saving} onSave={async () => {
      setSaving(true)
      await save(sectionKey, form)
      setSaving(false)
    }}>
      <SwitchField label="Section visible" checked={form.visible} onChange={(visible) => setForm((f) => ({ ...f, visible }))} />
      <Field label="Eyebrow" hint="Small label above the heading.">
        <Input value={form.eyebrow ?? ''} onChange={(e) => setForm((f) => ({ ...f, eyebrow: e.target.value }))} />
      </Field>
      <Field label="Title">
        <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
      </Field>
      <Field label="Subtitle">
        <Textarea rows={2} value={form.subtitle ?? ''} onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))} />
      </Field>
    </SettingsSection>
  )
}

// ─── Home: About block ───────────────────────────────────────────────────────

function HomeAboutSection() {
  const { settings } = useSettings()
  const save = useSaveSection()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<AppSettings['homeAbout']>(settings.homeAbout)

  return (
    <SettingsSection
      title="Home — About block"
      description="Who you are, an image and the bullet points that build trust."
      saving={saving}
      onSave={async () => {
        setSaving(true)
        await save('homeAbout', form)
        setSaving(false)
      }}
    >
      <SwitchField label="Section visible" checked={form.visible} onChange={(visible) => setForm((f) => ({ ...f, visible }))} />
      <Field label="Eyebrow">
        <Input value={form.eyebrow ?? ''} onChange={(e) => setForm((f) => ({ ...f, eyebrow: e.target.value }))} />
      </Field>
      <Field label="Title">
        <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
      </Field>
      <Field label="Subtitle">
        <Textarea rows={3} value={form.subtitle ?? ''} onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))} />
      </Field>
      <Field label="Image">
        <MediaPicker value={form.image} onChange={(image) => setForm((f) => ({ ...f, image }))} label="Pick image" folder="home" />
      </Field>
      <Field label="Points" hint="One point per line.">
        <Textarea
          rows={5}
          value={form.points.join('\n')}
          onChange={(e) => setForm((f) => ({ ...f, points: e.target.value.split('\n').filter((l) => l.trim()) }))}
        />
      </Field>
    </SettingsSection>
  )
}

// ─── Home: Why choose us ─────────────────────────────────────────────────────

function ItemsEditor({
  items,
  onChange,
  addLabel,
}: {
  items: FeatureItem[]
  onChange: (items: FeatureItem[]) => void
  addLabel: string
}) {
  return (
    <div className="space-y-2">
      {items.map((item, i) => (
        <div key={item.id} className="space-y-2 rounded-xl border p-3">
          <div className="flex items-center gap-2">
            <Input
              value={item.icon}
              placeholder="Icon name (e.g. Rocket)"
              className="h-9 w-44 shrink-0 font-mono text-xs"
              onChange={(e) => onChange(items.map((it, idx) => (idx === i ? { ...it, icon: e.target.value } : it)))}
            />
            <Input
              value={item.title}
              placeholder="Title"
              className="h-9 flex-1"
              onChange={(e) => onChange(items.map((it, idx) => (idx === i ? { ...it, title: e.target.value } : it)))}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9 shrink-0 rounded-full text-muted-foreground hover:text-red-600"
              onClick={() => onChange(items.filter((_, idx) => idx !== i))}
              aria-label="Remove item"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex items-start gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <Icon name={item.icon} className="h-4 w-4 text-primary" />
            </span>
            <Textarea
              rows={2}
              value={item.description}
              placeholder="Description"
              onChange={(e) => onChange(items.map((it, idx) => (idx === i ? { ...it, description: e.target.value } : it)))}
            />
          </div>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="rounded-full"
        onClick={() => onChange([...items, { id: uid('w'), icon: 'Sparkles', title: '', description: '' }])}
      >
        <Plus className="mr-1 h-4 w-4" /> {addLabel}
      </Button>
    </div>
  )
}

function HomeWhySection() {
  const { settings } = useSettings()
  const save = useSaveSection()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<AppSettings['homeWhy']>(settings.homeWhy)

  return (
    <SettingsSection
      title="Home — Why choose us"
      description="Icon cards that explain your advantage."
      saving={saving}
      onSave={async () => {
        setSaving(true)
        await save('homeWhy', { ...form, items: form.items.filter((i) => i.title.trim()) })
        setSaving(false)
      }}
    >
      <SwitchField label="Section visible" checked={form.visible} onChange={(visible) => setForm((f) => ({ ...f, visible }))} />
      <Field label="Eyebrow">
        <Input value={form.eyebrow ?? ''} onChange={(e) => setForm((f) => ({ ...f, eyebrow: e.target.value }))} />
      </Field>
      <Field label="Title">
        <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
      </Field>
      <Field label="Subtitle">
        <Textarea rows={2} value={form.subtitle ?? ''} onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))} />
      </Field>
      <Field label="Items" hint="Icon names come from the Lucide set used by the site (e.g. Rocket, ShieldCheck).">
        <ItemsEditor items={form.items} onChange={(items) => setForm((f) => ({ ...f, items }))} addLabel="Add item" />
      </Field>
    </SettingsSection>
  )
}

// ─── Home: CTA band ──────────────────────────────────────────────────────────

function HomeCtaSection() {
  const { settings } = useSettings()
  const save = useSaveSection()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<AppSettings['homeCta']>({
    ...settings.homeCta,
    secondaryCta: settings.homeCta.secondaryCta ?? { label: '', href: '' },
    image: settings.homeCta.image ?? '',
  })

  return (
    <SettingsSection
      title="Home — CTA band"
      description="The closing call-to-action section of the home page."
      saving={saving}
      onSave={async () => {
        setSaving(true)
        await save('homeCta', form)
        setSaving(false)
      }}
    >
      <SwitchField label="Section visible" checked={form.visible} onChange={(visible) => setForm((f) => ({ ...f, visible }))} />
      <Field label="Title">
        <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
      </Field>
      <Field label="Subtitle">
        <Textarea rows={2} value={form.subtitle} onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))} />
      </Field>
      <CtaFields label="Primary button" value={form.primaryCta} onChange={(primaryCta) => setForm((f) => ({ ...f, primaryCta }))} />
      <CtaFields
        label="Secondary button"
        value={form.secondaryCta ?? { label: '', href: '' }}
        onChange={(secondaryCta) => setForm((f) => ({ ...f, secondaryCta }))}
      />
      <Field label="Background image">
        <MediaPicker value={form.image} onChange={(image) => setForm((f) => ({ ...f, image }))} label="Pick image" folder="home" />
      </Field>
    </SettingsSection>
  )
}

// ─── About page ──────────────────────────────────────────────────────────────

function AboutSection() {
  const { settings } = useSettings()
  const save = useSaveSection()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<AppSettings['about']>(settings.about)

  return (
    <SettingsSection
      title="About page"
      description="Story, mission, vision, values and team shown on the About page."
      saving={saving}
      onSave={async () => {
        setSaving(true)
        await save('about', form)
        setSaving(false)
      }}
    >
      <Field label="Hero title">
        <Input value={form.heroTitle} onChange={(e) => setForm((f) => ({ ...f, heroTitle: e.target.value }))} />
      </Field>
      <Field label="Hero subtitle">
        <Textarea rows={2} value={form.heroSubtitle} onChange={(e) => setForm((f) => ({ ...f, heroSubtitle: e.target.value }))} />
      </Field>
      <Field label="Intro">
        <Textarea rows={4} value={form.intro} onChange={(e) => setForm((f) => ({ ...f, intro: e.target.value }))} />
      </Field>
      <Field label="Story">
        <Textarea rows={5} value={form.story} onChange={(e) => setForm((f) => ({ ...f, story: e.target.value }))} />
      </Field>
      <Field label="Image">
        <MediaPicker value={form.image} onChange={(image) => setForm((f) => ({ ...f, image }))} label="Pick image" folder="about" />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        {(['mission', 'vision'] as const).map((k) => (
          <div key={k} className="space-y-3 rounded-xl border p-3">
            <p className="text-sm font-medium capitalize">{k}</p>
            <Field label="Icon name">
              <Input
                value={form[k].icon}
                className="font-mono text-xs"
                onChange={(e) =>
                  setForm((f) =>
                    k === 'mission'
                      ? { ...f, mission: { ...f.mission, icon: e.target.value } }
                      : { ...f, vision: { ...f.vision, icon: e.target.value } }
                  )
                }
              />
            </Field>
            <Field label="Title">
              <Input
                value={form[k].title}
                onChange={(e) =>
                  setForm((f) =>
                    k === 'mission'
                      ? { ...f, mission: { ...f.mission, title: e.target.value } }
                      : { ...f, vision: { ...f.vision, title: e.target.value } }
                  )
                }
              />
            </Field>
            <Field label="Text">
              <Textarea
                rows={3}
                value={form[k].text}
                onChange={(e) =>
                  setForm((f) =>
                    k === 'mission'
                      ? { ...f, mission: { ...f.mission, text: e.target.value } }
                      : { ...f, vision: { ...f.vision, text: e.target.value } }
                  )
                }
              />
            </Field>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">Values</p>
        {form.values.map((v, i) => (
          <div key={v.id} className="space-y-2 rounded-xl border p-3">
            <div className="flex items-center gap-2">
              <Input
                value={v.icon}
                placeholder="Icon name"
                className="h-9 w-40 shrink-0 font-mono text-xs"
                onChange={(e) =>
                  setForm((f) => ({ ...f, values: f.values.map((x, idx) => (idx === i ? { ...x, icon: e.target.value } : x)) }))
                }
              />
              <Input
                value={v.title}
                placeholder="Title"
                className="h-9 flex-1"
                onChange={(e) =>
                  setForm((f) => ({ ...f, values: f.values.map((x, idx) => (idx === i ? { ...x, title: e.target.value } : x)) }))
                }
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-9 w-9 shrink-0 rounded-full text-muted-foreground hover:text-red-600"
                onClick={() => setForm((f) => ({ ...f, values: f.values.filter((_, idx) => idx !== i) }))}
                aria-label="Remove value"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <Textarea
              rows={2}
              value={v.description}
              placeholder="Description"
              onChange={(e) =>
                setForm((f) => ({ ...f, values: f.values.map((x, idx) => (idx === i ? { ...x, description: e.target.value } : x)) }))
              }
            />
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={() =>
            setForm((f) => ({ ...f, values: [...f.values, { id: uid('v'), icon: 'Sparkles', title: '', description: '' } as ValueItem] }))
          }
        >
          <Plus className="mr-1 h-4 w-4" /> Add value
        </Button>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">Team</p>
        {form.team.map((t, i) => (
          <div key={t.id} className="space-y-3 rounded-xl border p-3">
            <div className="flex items-center gap-2">
              <Input
                value={t.name}
                placeholder="Name"
                className="h-9 w-40 shrink-0"
                onChange={(e) =>
                  setForm((f) => ({ ...f, team: f.team.map((x, idx) => (idx === i ? { ...x, name: e.target.value } : x)) }))
                }
              />
              <Input
                value={t.role}
                placeholder="Role"
                className="h-9 flex-1"
                onChange={(e) =>
                  setForm((f) => ({ ...f, team: f.team.map((x, idx) => (idx === i ? { ...x, role: e.target.value } : x)) }))
                }
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-9 w-9 shrink-0 rounded-full text-muted-foreground hover:text-red-600"
                onClick={() => setForm((f) => ({ ...f, team: f.team.filter((_, idx) => idx !== i) }))}
                aria-label="Remove team member"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <MediaPicker
              value={t.photo ?? ''}
              onChange={(photo) => setForm((f) => ({ ...f, team: f.team.map((x, idx) => (idx === i ? { ...x, photo: photo || undefined } : x)) }))}
              label="Pick photo"
              folder="team"
            />
            <Textarea
              rows={2}
              value={t.bio ?? ''}
              placeholder="Short bio"
              onChange={(e) =>
                setForm((f) => ({ ...f, team: f.team.map((x, idx) => (idx === i ? { ...x, bio: e.target.value } : x)) }))
              }
            />
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={() =>
            setForm((f) => ({ ...f, team: [...f.team, { id: uid('t'), name: '', role: '' } as TeamItem] }))
          }
        >
          <Plus className="mr-1 h-4 w-4" /> Add team member
        </Button>
      </div>
    </SettingsSection>
  )
}

// ─── Contact ─────────────────────────────────────────────────────────────────

function ContactSection() {
  const { settings } = useSettings()
  const save = useSaveSection()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<AppSettings['contact']>(settings.contact)

  return (
    <SettingsSection
      title="Contact page"
      description="Contact details and the map embed shown on the contact page and footer."
      saving={saving}
      onSave={async () => {
        setSaving(true)
        await save('contact', form)
        setSaving(false)
      }}
    >
      <Field label="Intro">
        <Textarea rows={3} value={form.intro} onChange={(e) => setForm((f) => ({ ...f, intro: e.target.value }))} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email">
          <Input value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
        </Field>
        <Field label="Phone">
          <Input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
        </Field>
        <Field label="WhatsApp">
          <Input value={form.whatsapp} onChange={(e) => setForm((f) => ({ ...f, whatsapp: e.target.value }))} />
        </Field>
        <Field label="Office hours">
          <Input value={form.hours} onChange={(e) => setForm((f) => ({ ...f, hours: e.target.value }))} />
        </Field>
      </div>
      <Field label="Address">
        <Textarea rows={2} value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} />
      </Field>
      <Field label="Map embed URL" hint="Google Maps embed src URL.">
        <Input value={form.mapUrl} onChange={(e) => setForm((f) => ({ ...f, mapUrl: e.target.value }))} />
      </Field>
    </SettingsSection>
  )
}

// ─── Footer ──────────────────────────────────────────────────────────────────

function FooterSection() {
  const { settings } = useSettings()
  const save = useSaveSection()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<AppSettings['footer']>(settings.footer)

  return (
    <SettingsSection
      title="Footer"
      description="Footer text, copyright line and bottom note."
      saving={saving}
      onSave={async () => {
        setSaving(true)
        await save('footer', form)
        setSaving(false)
      }}
    >
      <Field label="About text">
        <Textarea rows={3} value={form.about} onChange={(e) => setForm((f) => ({ ...f, about: e.target.value }))} />
      </Field>
      <Field label="Copyright">
        <Input value={form.copyright} onChange={(e) => setForm((f) => ({ ...f, copyright: e.target.value }))} />
      </Field>
      <Field label="Bottom note">
        <Input value={form.bottomNote} onChange={(e) => setForm((f) => ({ ...f, bottomNote: e.target.value }))} />
      </Field>
    </SettingsSection>
  )
}

// ─── Payments config ─────────────────────────────────────────────────────────

function PaymentsSection() {
  const { settings } = useSettings()
  const save = useSaveSection()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<AppSettings['payments']>(settings.payments)

  return (
    <SettingsSection
      title="Payment methods"
      description="Manual payment options students can choose from, plus the instructions shown before they submit."
      saving={saving}
      onSave={async () => {
        setSaving(true)
        await save('payments', { ...form, methods: form.methods.map((m) => m.trim()).filter(Boolean) })
        setSaving(false)
      }}
    >
      <Field label="Methods">
        <TextListEditor
          items={form.methods}
          onChange={(methods) => setForm((f) => ({ ...f, methods }))}
          placeholder="e.g. EasyPaisa"
          addLabel="Add method"
          emptyHint="No payment methods yet — students won't be able to pay manually."
        />
      </Field>
      <Field label="Instructions" hint="Shown on the course payment form.">
        <Textarea rows={5} value={form.instructions} onChange={(e) => setForm((f) => ({ ...f, instructions: e.target.value }))} />
      </Field>
    </SettingsSection>
  )
}

// ─── AI Assistant (Digital AI) ──────────────────────────────────────────────

function AiAssistantSection() {
  const { settings } = useSettings()
  const save = useSaveSection()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<AppSettings['aiAssistant']>(settings.aiAssistant)

  return (
    <SettingsSection
      title="Digital AI assistant"
      description="The floating website assistant. Its answers are grounded in your live services, courses and software store data."
      saving={saving}
      onSave={async () => {
        setSaving(true)
        await save('aiAssistant', {
          ...form,
          name: form.name.trim() || 'Digital AI',
          welcome: form.welcome.trim(),
          quickQuestions: form.quickQuestions.map((q) => q.trim()).filter(Boolean),
        })
        setSaving(false)
      }}
    >
      <SwitchField
        label="Show floating assistant"
        description="Display the Digital AI button on every public page."
        checked={form.visible}
        onChange={(visible) => setForm((f) => ({ ...f, visible }))}
      />
      <Field label="Assistant name" hint="Shown on the floating button and chat header.">
        <Input
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          placeholder="Digital AI"
          maxLength={40}
        />
      </Field>
      <Field label="Welcome message" hint="The first message visitors see when they open the chat.">
        <Textarea
          rows={3}
          value={form.welcome}
          onChange={(e) => setForm((f) => ({ ...f, welcome: e.target.value }))}
          maxLength={600}
        />
      </Field>
      <Field label="Quick questions" hint="One per line — shown as one-tap suggestions.">
        <Textarea
          rows={4}
          value={form.quickQuestions.join('\n')}
          onChange={(e) => setForm((f) => ({ ...f, quickQuestions: e.target.value.split('\n') }))}
        />
      </Field>
    </SettingsSection>
  )
}

// ─── Page shell ──────────────────────────────────────────────────────────────

const sKey = (v: unknown) => JSON.stringify(v)

export default function SettingsPage() {
  const { settings, loading } = useSettings()

  if (loading) {
    return (
      <div>
        <AdminHeader title="Settings" description="Every section of the site, editable in one place." icon="Settings" />
        <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading settings...
        </div>
      </div>
    )
  }

  return (
    <div>
      <AdminHeader
        title="Settings"
        description="Every section of the site, editable in one place. Changes go live immediately after saving."
        icon="Settings"
      />

      <Tabs defaultValue="branding">
        <TabsList className="mb-5 h-auto w-full flex-wrap justify-start gap-1 rounded-2xl p-1.5">
          <TabsTrigger value="branding">Branding</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
          <TabsTrigger value="seo">SEO</TabsTrigger>
          <TabsTrigger value="navigation">Navigation</TabsTrigger>
          <TabsTrigger value="social">Social</TabsTrigger>
          <TabsTrigger value="home">Home</TabsTrigger>
          <TabsTrigger value="pages">Pages</TabsTrigger>
          <TabsTrigger value="contact-footer">Contact &amp; Footer</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
          <TabsTrigger value="ai-assistant">Digital AI</TabsTrigger>
        </TabsList>

        {/* Sections are keyed by their current settings value: whenever the provider
            refreshes (initial load or after a save), the active editors remount and
            resync with the canonical server state. */}
        <TabsContent value="branding" className="space-y-6">
          <BrandingSection key={sKey(settings.branding)} />
        </TabsContent>

        <TabsContent value="appearance" className="space-y-6">
          <ThemeSection key={sKey(settings.theme)} />
        </TabsContent>

        <TabsContent value="seo" className="space-y-6">
          <SeoSection key={sKey(settings.seo)} />
        </TabsContent>

        <TabsContent value="navigation" className="space-y-6">
          <NavSection key={sKey(settings.nav)} />
        </TabsContent>

        <TabsContent value="social" className="space-y-6">
          <SocialSection key={sKey(settings.social)} />
        </TabsContent>

        <TabsContent value="home" className="space-y-6">
          <HeroSection key={sKey(settings.hero)} />
          <MarqueeSection key={sKey(settings.marquee)} />
          <SectionMetaEditor
            key={`homeServices-${sKey(settings.homeServices)}`}
            sectionKey="homeServices"
            cardTitle="Home — Services block"
            cardDescription="Heading text for the services section on the home page."
          />
          <HomeAboutSection key={sKey(settings.homeAbout)} />
          <SectionMetaEditor
            key={`homeCourses-${sKey(settings.homeCourses)}`}
            sectionKey="homeCourses"
            cardTitle="Home — Courses block"
            cardDescription="Heading text for the courses section on the home page."
          />
          <HomeWhySection key={sKey(settings.homeWhy)} />
          <SectionMetaEditor
            key={`homeTestimonials-${sKey(settings.homeTestimonials)}`}
            sectionKey="homeTestimonials"
            cardTitle="Home — Testimonials block"
            cardDescription="Heading text for the testimonials section on the home page."
          />
          <SectionMetaEditor
            key={`homeSoftware-${sKey(settings.homeSoftware)}`}
            sectionKey="homeSoftware"
            cardTitle="Home — Software Store block"
            cardDescription="Heading text for the software store preview section on the home page."
          />
          <SectionMetaEditor
            key={`homeFaq-${sKey(settings.homeFaq)}`}
            sectionKey="homeFaq"
            cardTitle="Home — FAQ block"
            cardDescription="Heading text for the FAQ section on the home page."
          />
          <HomeCtaSection key={sKey(settings.homeCta)} />
        </TabsContent>

        <TabsContent value="pages" className="space-y-6">
          <AboutSection key={sKey(settings.about)} />
          <SectionMetaEditor
            key={`servicesPage-${sKey(settings.servicesPage)}`}
            sectionKey="servicesPage"
            cardTitle="Services page header"
            cardDescription="Top heading of the public services page."
          />
          <SectionMetaEditor
            key={`coursesPage-${sKey(settings.coursesPage)}`}
            sectionKey="coursesPage"
            cardTitle="Courses page header"
            cardDescription="Top heading of the public courses page."
          />
          <SectionMetaEditor
            key={`softwarePage-${sKey(settings.softwarePage)}`}
            sectionKey="softwarePage"
            cardTitle="Software Store page header"
            cardDescription="Top heading of the public software store page."
          />
        </TabsContent>

        <TabsContent value="contact-footer" className="space-y-6">
          <ContactSection key={sKey(settings.contact)} />
          <FooterSection key={sKey(settings.footer)} />
        </TabsContent>

        <TabsContent value="payments" className="space-y-6">
          <PaymentsSection key={sKey(settings.payments)} />
        </TabsContent>

        <TabsContent value="ai-assistant" className="space-y-6">
          <AiAssistantSection key={sKey(settings.aiAssistant)} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
