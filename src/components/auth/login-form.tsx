'use client'

import { useState } from 'react'
import { Eye, EyeOff, Loader2, LogIn } from 'lucide-react'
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

export default function LoginForm() {
  const { login, loading } = useSession()
  const { settings } = useSettings()
  const siteName = settings.branding.siteName

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const busy = submitting || loading

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setSubmitting(true)
    try {
      const user = await login(email.trim(), password)
      toast.success(`Welcome back, ${user.name}`)
      navigateTo(user.role === 'admin' ? '/admin' : '/dashboard')
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Something went wrong')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card className="rounded-2xl border bg-card shadow-lg shadow-primary/10">
      <CardHeader className="p-6 pb-2">
        <CardTitle className="font-heading text-2xl font-bold tracking-tight">Welcome back</CardTitle>
        <CardDescription>Sign in to continue your courses and track your progress.</CardDescription>
      </CardHeader>
      <CardContent className="p-6 pt-4">
        <form onSubmit={onSubmit} className="space-y-4" aria-label="Sign in form">
          <div className="space-y-2">
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11"
              aria-label="Email address"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="login-password">Password</Label>
            <div className="relative">
              <Input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                placeholder="Your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 pr-12"
                aria-label="Password"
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
          </div>

          <Button
            type="submit"
            size="lg"
            className="h-11 w-full rounded-full"
            disabled={busy}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <LogIn className="h-4 w-4" aria-hidden="true" />}
            {busy ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>

        <Separator className="my-5" />

        <p className="text-center text-sm text-muted-foreground">
          New to {siteName}?{' '}
          <button
            type="button"
            onClick={() => navigateTo('/register')}
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            Create an account
          </button>
        </p>
      </CardContent>
    </Card>
  )
}
