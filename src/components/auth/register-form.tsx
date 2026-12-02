'use client'

import { useMemo, useState } from 'react'
import { Eye, EyeOff, Loader2, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { ApiError } from '@/lib/client/api'
import { useSession } from '@/lib/client/session'
import { navigateTo } from '@/hooks/use-hash-route'
import { useSettings } from '@/lib/client/settings'

interface FormErrors {
  name?: string
  email?: string
  password?: string
  confirm?: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function RegisterForm() {
  const { register, loading } = useSession()
  const { settings } = useSettings()
  const siteName = settings.branding.siteName

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [tried, setTried] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const busy = submitting || loading

  const errors = useMemo<FormErrors>(() => {
    const result: FormErrors = {}
    if (name.trim().length < 2) result.name = 'Please enter your full name (at least 2 characters).'
    if (!EMAIL_RE.test(email.trim())) result.email = 'Please enter a valid email address.'
    if (password.length < 8) result.password = 'Password must be at least 8 characters.'
    if (confirm !== password) result.confirm = 'Passwords do not match.'
    return result
  }, [name, email, password, confirm])

  const showError = (key: keyof FormErrors): string | undefined =>
    tried ? errors[key] : undefined

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setTried(true)
    if (busy || Object.keys(errors).length > 0) return
    setSubmitting(true)
    try {
      await register(name.trim(), email.trim(), password)
      toast.success('Account created — welcome!')
      navigateTo('/dashboard')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Something went wrong')
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass = 'h-11'

  return (
    <Card className="rounded-2xl border bg-card shadow-lg shadow-primary/10">
      <CardHeader className="p-6 pb-2">
        <CardTitle className="font-heading text-2xl font-bold tracking-tight">Create your account</CardTitle>
        <CardDescription>Join {siteName} and start learning skills that pay — free courses included.</CardDescription>
      </CardHeader>
      <CardContent className="p-6 pt-4">
        <form onSubmit={onSubmit} className="space-y-4" aria-label="Create account form" noValidate>
          <div className="space-y-2">
            <Label htmlFor="register-name">Full name</Label>
            <Input
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              required
              placeholder="e.g. Ahmed Raza"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
              aria-label="Full name"
              aria-invalid={Boolean(showError('name'))}
            />
            {showError('name') ? <p className="text-xs text-destructive">{showError('name')}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="register-email">Email</Label>
            <Input
              id="register-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              aria-label="Email address"
              aria-invalid={Boolean(showError('email'))}
            />
            {showError('email') ? <p className="text-xs text-destructive">{showError('email')}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="register-password">Password</Label>
            <div className="relative">
              <Input
                id="register-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 pr-12"
                aria-label="Password"
                aria-invalid={Boolean(showError('password'))}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {showError('password') ? <p className="text-xs text-destructive">{showError('password')}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="register-confirm">Confirm password</Label>
            <Input
              id="register-confirm"
              name="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              placeholder="Repeat your password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className={inputClass}
              aria-label="Confirm password"
              aria-invalid={Boolean(showError('confirm'))}
            />
            {showError('confirm') ? <p className="text-xs text-destructive">{showError('confirm')}</p> : null}
          </div>

          <Button
            type="submit"
            size="lg"
            className="h-11 w-full rounded-full"
            disabled={busy}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <UserPlus className="h-4 w-4" aria-hidden="true" />}
            {busy ? 'Creating account…' : 'Create account'}
          </Button>
        </form>

        <Separator className="my-5" />

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{' '}
          <button
            type="button"
            onClick={() => navigateTo('/login')}
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            Sign in
          </button>
        </p>
      </CardContent>
    </Card>
  )
}
