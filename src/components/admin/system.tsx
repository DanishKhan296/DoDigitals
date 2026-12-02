'use client'

// System & database status (Supabase-only), schema diagnostics + migration,
// and admin account management (change password).

import { useCallback, useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  KeyRound,
  Loader2,
  RefreshCw,
  Server,
  ShieldCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { api, ApiError } from '@/lib/client/api'
import type { HealthInfo } from '@/lib/types'
import { useSession } from '@/lib/client/session'
import { AdminHeader, TagBadge, toastError } from './bits'
import { formatDate } from '@/components/shared/ui-bits'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'

interface SystemInfo {
  storage: string
  supabaseConfigured: boolean
  status: string
  schemaReady: boolean
  message: string
  lastError?: string
  projectRef: string
  poolerHost: string
  canAutoMigrate: boolean
}

function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    if (!currentPassword || !newPassword) {
      toast.error('Enter your current and new password')
      return
    }
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match')
      return
    }
    setSaving(true)
    try {
      await api.auth.updateProfile({ currentPassword, newPassword })
      toast.success('Password updated')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      toastError(err, 'Failed to update password')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        void submit()
      }}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="current-password">Current password</Label>
          <Input
            id="current-password"
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="new-password">New password</Label>
          <Input
            id="new-password"
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirm-password">Confirm new password</Label>
          <Input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </div>
      </div>
      <div className="flex justify-end">
        <Button type="submit" className="rounded-full" disabled={saving}>
          {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <KeyRound className="mr-1 h-4 w-4" />}
          Update password
        </Button>
      </div>
    </form>
  )
}

export default function SystemPage() {
  const { user } = useSession()
  const [health, setHealth] = useState<HealthInfo | null>(null)
  const [system, setSystem] = useState<SystemInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [migrating, setMigrating] = useState(false)
  const [migrateResult, setMigrateResult] = useState<{ ok: boolean; message: string } | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [h, s] = await Promise.all([api.health(), api.admin.system()])
      setHealth(h)
      setSystem(s)
    } catch (err) {
      toastError(err, 'Failed to load system status')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const runMigration = async () => {
    setMigrating(true)
    setMigrateResult(null)
    try {
      const res = await api.admin.migrate()
      setMigrateResult({ ok: res.success, message: res.message })
      if (res.success) toast.success('Schema applied — database is ready.')
      await load()
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Migration failed.'
      setMigrateResult({ ok: false, message })
      toastError(err, 'Migration failed')
    } finally {
      setMigrating(false)
    }
  }

  const schemaReady = system?.schemaReady ?? false

  return (
    <div>
      <AdminHeader
        title="System"
        description="Supabase database status, schema diagnostics and your admin account."
        icon="Server"
      />

      <div className="space-y-6">
        {/* Database status */}
        <Card className="rounded-2xl border bg-card">
          <CardHeader className="pb-4">
            <CardTitle className="font-heading text-lg font-bold tracking-tight">
              Supabase PostgreSQL — the only database
            </CardTitle>
            <CardDescription>
              All site data and uploads live in Supabase (tables + Storage buckets). There is no local fallback.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {loading ? (
              <div className="flex items-center py-4 text-sm text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Checking system status...
              </div>
            ) : (
              <>
                <div
                  className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${
                    schemaReady
                      ? 'border-emerald-200 bg-emerald-500/10'
                      : 'border-amber-200 bg-amber-500/10'
                  }`}
                >
                  {schemaReady ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
                  )}
                  <div>
                    <p
                      className={`text-sm font-semibold ${
                        schemaReady ? 'text-emerald-600' : 'text-amber-600'
                      }`}
                    >
                      {schemaReady
                        ? 'Supabase connected — schema applied and reachable'
                        : system?.supabaseConfigured
                          ? 'Supabase reachable — schema not applied yet'
                          : 'Supabase credentials missing'}
                    </p>
                    <p className="text-xs text-muted-foreground">{system?.message}</p>
                  </div>
                </div>

                {system && !system.schemaReady ? (
                  <Alert className="border-primary/30 text-muted-foreground">
                    <Database className="h-4 w-4 text-primary" />
                    <AlertTitle className="text-foreground">Complete the one-time setup</AlertTitle>
                    <AlertDescription>
                      <ol className="list-decimal space-y-1 pl-4">
                        <li>
                          Option A — run <code className="rounded bg-muted px-1 text-xs">supabase/schema.sql</code> in
                          the Supabase SQL Editor (project{' '}
                          <code className="rounded bg-muted px-1 text-xs">{system.projectRef}</code>), then click
                          &quot;Recheck status&quot;.
                        </li>
                        <li>
                          Option B — set <code className="rounded bg-muted px-1 text-xs">SUPABASE_DB_PASSWORD</code>{' '}
                          in the server environment and press &quot;Apply schema automatically&quot; below.
                        </li>
                      </ol>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          className="rounded-full"
                          onClick={() => void runMigration()}
                          disabled={migrating || !system.canAutoMigrate}
                        >
                          {migrating ? (
                            <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                          ) : (
                            <ShieldCheck className="mr-1.5 h-4 w-4" />
                          )}
                          Apply schema automatically
                        </Button>
                        <Button size="sm" variant="outline" className="rounded-full" onClick={() => void load()}>
                          <RefreshCw className="mr-1.5 h-4 w-4" /> Recheck status
                        </Button>
                      </div>
                      {migrateResult ? (
                        <p
                          className={`mt-3 text-xs ${migrateResult.ok ? 'text-emerald-600' : 'text-destructive'}`}
                          role="status"
                        >
                          {migrateResult.message}
                        </p>
                      ) : null}
                      {!system.canAutoMigrate ? (
                        <p className="mt-2 text-xs text-muted-foreground">
                          Automatic migration needs a database password (SUPABASE_DB_PASSWORD). Without it, use the
                          SQL Editor option.
                        </p>
                      ) : null}
                    </AlertDescription>
                  </Alert>
                ) : null}

                {system?.lastError ? (
                  <p className="rounded-xl bg-destructive/10 px-4 py-3 text-xs text-destructive">
                    Last migration error: {system.lastError}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <TagBadge>
                    <Database className="mr-1 inline h-3 w-3" /> Project {system?.projectRef ?? '—'}
                  </TagBadge>
                  <TagBadge>Pooler {system?.poolerHost ?? '—'}</TagBadge>
                  <TagBadge>Mode: {system?.storage ?? 'supabase'} (Supabase only)</TagBadge>
                  {health ? (
                    <>
                      <TagBadge>
                        <Server className="mr-1 inline h-3 w-3" /> Version {health.version}
                      </TagBadge>
                      <TagBadge>AI assistant: {health.aiConfigured ? 'configured' : 'not configured'}</TagBadge>
                      <TagBadge>Checked {formatDate(health.time)}</TagBadge>
                    </>
                  ) : null}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Admin account */}
        <Card className="rounded-2xl border bg-card">
          <CardHeader className="pb-4">
            <CardTitle className="font-heading text-lg font-bold tracking-tight">Admin account</CardTitle>
            <CardDescription>Your sign-in details and password.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 font-heading text-sm font-bold text-primary">
                {(user?.name ?? 'A').slice(0, 2).toUpperCase()}
              </span>
              <div>
                <p className="font-semibold">{user?.name ?? 'Admin'}</p>
                <p className="text-sm text-muted-foreground">{user?.email ?? ''}</p>
              </div>
              <div className="ml-auto flex flex-wrap items-center gap-2">
                <TagBadge>Role: {user?.role ?? 'admin'}</TagBadge>
                <TagBadge>Last login: {user?.lastLoginAt ? formatDate(user.lastLoginAt) : 'this session'}</TagBadge>
              </div>
            </div>
            <Separator />
            <ChangePasswordForm />
          </CardContent>
        </Card>

        {/* Security note */}
        <Card className="rounded-2xl border border-amber-200 bg-card">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 font-heading text-lg font-bold tracking-tight">
              <AlertTriangle className="h-5 w-5 text-amber-600" /> Security checklist
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              If this deployment still uses the seeded default admin password, change it above immediately — the
              default is widely known in demo environments.
            </p>
            <p>Review the Users page regularly and remove accounts that no longer need admin access.</p>
            <p>
              Secrets (SUPABASE_SERVICE_ROLE_KEY, database password) live only in server-side environment
              variables — they are never sent to the browser.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
