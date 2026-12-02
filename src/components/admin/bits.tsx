'use client'

// Shared admin building blocks: headers, badges, dialogs, pickers, list editors.

import type { ReactNode } from 'react'
import { ArrowDown, ArrowUp, Loader2, Plus, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { ApiError } from '@/lib/client/api'
import { cn } from '@/lib/utils'
import type { PaymentStatus } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Icon } from '@/components/shared/icon'

// ─── Error / misc helpers ────────────────────────────────────────────────────

export function toastError(err: unknown, fallback = 'Action failed') {
  toast.error(err instanceof ApiError ? err.message : fallback)
}

export function uid(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

// ─── Page header ─────────────────────────────────────────────────────────────

export function AdminHeader({
  title,
  description,
  icon,
  children,
}: {
  title: string
  description?: string
  icon?: string
  children?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex items-start gap-3">
        {icon ? (
          <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
            <Icon name={icon} className="h-5 w-5 text-primary" />
          </span>
        ) : null}
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
          {description ? <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p> : null}
        </div>
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
    </div>
  )
}

// ─── Status badges ───────────────────────────────────────────────────────────

export function StatusBadge({ status }: { status: PaymentStatus }) {
  if (status === 'approved') {
    return <Badge className="border-transparent bg-emerald-500/15 text-emerald-600">Approved</Badge>
  }
  if (status === 'rejected') {
    return <Badge className="border-transparent bg-red-500/15 text-red-600">Rejected</Badge>
  }
  return <Badge className="border-transparent bg-amber-500/15 text-amber-600">Pending</Badge>
}

function Badge({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium',
        className
      )}
    >
      {children}
    </span>
  )
}

export function TagBadge({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <Badge className={cn('border border-border bg-muted text-muted-foreground', className)}>{children}</Badge>
  )
}

// ─── Confirm dialog ──────────────────────────────────────────────────────────

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Delete',
  loading = false,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel?: string
  loading?: boolean
  onConfirm: () => void | Promise<void>
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="rounded-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading} className="rounded-full">
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={loading}
            onClick={(e) => {
              e.preventDefault()
              void onConfirm()
            }}
            className="rounded-full bg-red-600 text-white hover:bg-red-700"
          >
            {loading ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Trash2 className="mr-1 h-4 w-4" />}
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

// ─── Reorder arrows ──────────────────────────────────────────────────────────

export function ReorderButtons({
  onUp,
  onDown,
  canUp,
  canDown,
  disabled,
  className,
}: {
  onUp: () => void
  onDown: () => void
  canUp: boolean
  canDown: boolean
  disabled?: boolean
  className?: string
}) {
  return (
    <div className={cn('flex items-center gap-1', className)}>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8 rounded-full"
        disabled={disabled || !canUp}
        onClick={onUp}
        title="Move up"
        aria-label="Move up"
      >
        <ArrowUp className="h-4 w-4" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8 rounded-full"
        disabled={disabled || !canDown}
        onClick={onDown}
        title="Move down"
        aria-label="Move down"
      >
        <ArrowDown className="h-4 w-4" />
      </Button>
    </div>
  )
}

// ─── Form field wrappers ─────────────────────────────────────────────────────

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string
  hint?: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label className="text-sm font-medium">{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

export function SwitchField({
  label,
  description,
  checked,
  onChange,
  disabled,
}: {
  label: string
  description?: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border bg-muted/30 px-4 py-3">
      <div>
        <Label className="text-sm font-medium">{label}</Label>
        {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
      </div>
      <Switch checked={checked} onCheckedChange={onChange} disabled={disabled} aria-label={label} />
    </div>
  )
}

// ─── Editable list of short strings (service features, marquee items...) ─────

export function TextListEditor({
  items,
  onChange,
  placeholder,
  addLabel = 'Add item',
  emptyHint,
}: {
  items: string[]
  onChange: (items: string[]) => void
  placeholder?: string
  addLabel?: string
  emptyHint?: string
}) {
  return (
    <div className="space-y-2">
      {items.length === 0 && emptyHint ? (
        <p className="text-xs text-muted-foreground">{emptyHint}</p>
      ) : null}
      {items.map((item, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input
            value={item}
            placeholder={placeholder}
            onChange={(e) => {
              const next = [...items]
              next[i] = e.target.value
              onChange(next)
            }}
            className="h-9"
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
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="rounded-full"
        onClick={() => onChange([...items, ''])}
      >
        <Plus className="mr-1 h-4 w-4" /> {addLabel}
      </Button>
    </div>
  )
}

// ─── Icon picker (names supported by the shared Icon component) ──────────────

export const ICON_NAMES = [
  'Award',
  'BarChart3',
  'Bot',
  'Briefcase',
  'Camera',
  'CheckCircle2',
  'CircleDollarSign',
  'Clock',
  'Cloud',
  'Code2',
  'Cpu',
  'Database',
  'GraduationCap',
  'HeartHandshake',
  'Image',
  'Layout',
  'Lightbulb',
  'Mail',
  'MapPin',
  'Megaphone',
  'MessageSquare',
  'MonitorSmartphone',
  'Palette',
  'PenTool',
  'Phone',
  'Rocket',
  'Search',
  'Server',
  'Share2',
  'ShieldCheck',
  'ShoppingBag',
  'Smartphone',
  'Sparkles',
  'Star',
  'Target',
  'TrendingUp',
  'Users',
  'Video',
  'Wand2',
  'Youtube',
  'Zap',
] as const

export function IconPicker({ value, onChange }: { value: string; onChange: (icon: string) => void }) {
  return (
    <div className="grid grid-cols-8 gap-1.5 rounded-xl border p-3 sm:grid-cols-11">
      {ICON_NAMES.map((name) => (
        <button
          key={name}
          type="button"
          title={name}
          aria-label={`Icon ${name}`}
          onClick={() => onChange(name)}
          className={cn(
            'flex h-9 w-9 items-center justify-center rounded-lg border transition',
            value === name
              ? 'border-primary bg-primary/10 text-primary'
              : 'border-transparent text-muted-foreground hover:border-border hover:bg-muted'
          )}
        >
          <Icon name={name} className="h-4 w-4" />
        </button>
      ))}
    </div>
  )
}
