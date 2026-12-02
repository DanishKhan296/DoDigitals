'use client'

import { useState } from 'react'
import { CheckCircle2, CircleAlert, Database, ExternalLink, Loader2, RefreshCw, Terminal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { api, ApiError } from '@/lib/client/api'
import { useSession } from '@/lib/client/session'
import { useSetupStatus } from '@/lib/client/settings'

/**
 * Full-screen setup guide shown when the Supabase schema has not been applied
 * yet. Supabase is the only database — there is no fallback — so the site
 * stays on this screen until the operator completes the one-time setup.
 */
export function SetupScreen() {
  const { settings } = useSetupStatus()
  const { user } = useSession()
  const [working, setWorking] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null)

  const siteName = settings.branding?.siteName ?? 'Do Digitals'

  const runMigration = async () => {
    setWorking(true)
    setResult(null)
    try {
      const res = await api.admin.migrate()
      setResult({ ok: res.success, message: res.message })
      if (res.success) {
        setTimeout(() => window.location.reload(), 1200)
      }
    } catch (err) {
      const message =
        err instanceof ApiError && err.message
          ? err.message
          : 'Migration could not run. See the details below for the manual option.'
      setResult({ ok: false, message })
    } finally {
      setWorking(false)
    }
  }

  const recheck = () => {
    window.location.reload()
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-1/2 top-0 h-72 w-[40rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
      />
      <main className="relative w-full max-w-2xl">
        <div className="rounded-3xl border bg-card p-8 shadow-xl shadow-primary/10 sm:p-10">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Database className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-heading text-xl font-bold tracking-tight sm:text-2xl">
                Database setup required
              </h1>
              <p className="text-sm text-muted-foreground">
                {siteName} uses Supabase PostgreSQL as its only database.
              </p>
            </div>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
            The Supabase project is reachable, but its schema has not been applied yet — so there is
            nothing to load yet. This is a one-time step. Choose either option below:
          </p>

          <div className="mt-6 space-y-4">
            {/* Option 1 — SQL Editor */}
            <div className="rounded-2xl border p-5">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <Terminal className="h-4 w-4 text-primary" aria-hidden="true" />
                Option 1 — Apply the schema in the Supabase SQL Editor (recommended)
              </p>
              <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-muted-foreground">
                <li>Open your Supabase dashboard for project <code className="rounded bg-muted px-1 py-0.5 text-xs">dffznndispphznhimufv</code>.</li>
                <li>
                  Go to <span className="font-medium text-foreground">SQL Editor</span> and create a new
                  query.
                </li>
                <li>
                  Paste the contents of <code className="rounded bg-muted px-1 py-0.5 text-xs">supabase/schema.sql</code>{' '}
                  from this project and click <span className="font-medium text-foreground">Run</span>.
                </li>
                <li>Come back here and press &quot;Recheck connection&quot;.</li>
              </ol>
            </div>

            {/* Option 2 — auto migration */}
            <div className="rounded-2xl border p-5">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <Database className="h-4 w-4 text-primary" aria-hidden="true" />
                Option 2 — One-click migration from this panel
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                If a database password is configured on the server
                (<code className="rounded bg-muted px-1 py-0.5 text-xs">SUPABASE_DB_PASSWORD</code>), the app
                can apply the schema itself through the session pooler.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button className="rounded-full" onClick={() => void runMigration()} disabled={working}>
                  {working ? (
                    <>
                      <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
                      Applying schema...
                    </>
                  ) : (
                    'Apply schema now'
                  )}
                </Button>
                <Button variant="outline" className="rounded-full" onClick={recheck}>
                  <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Recheck connection
                </Button>
                {user?.role === 'admin' ? (
                  <Button variant="ghost" className="rounded-full" onClick={() => window.location.assign('#/admin/system')}>
                    Open Admin → System
                    <ExternalLink className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                ) : null}
              </div>
              {result ? (
                <p
                  className={`mt-3 flex items-start gap-2 text-sm ${result.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive'}`}
                  role="status"
                >
                  {result.ok ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  {result.message}
                  {result.ok ? ' Reloading…' : ''}
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-6 rounded-2xl bg-muted/40 p-4">
            <p className="text-xs leading-relaxed text-muted-foreground">
              <span className="font-semibold text-foreground">Why am I seeing this?</span> The application
              never uses a local database fallback — every record lives in Supabase. Until the schema
              (tables, security policies and storage buckets) exists, no data can be read or written.
              Your data is safe: this step does not delete or reset anything.
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
