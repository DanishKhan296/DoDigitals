'use client'

import dynamic from 'next/dynamic'
import { useEffect, useMemo } from 'react'
import { useHashRoute } from '@/hooks/use-hash-route'
import { useSession } from '@/lib/client/session'
import { SettingsProvider, useSetupStatus } from '@/lib/client/settings'
import { Header } from '@/components/site/header'
import { Footer } from '@/components/site/footer'
import { PageLoader } from '@/components/shared/ui-bits'
import { RequireAdmin, RequireAuth } from '@/components/shared/guards'
import { SetupScreen } from '@/components/shared/setup-screen'
import { Button } from '@/components/ui/button'

const MarketingApp = dynamic(() => import('@/components/marketing'), {
  loading: () => <PageLoader />,
})
const AdminApp = dynamic(() => import('@/components/admin'), {
  loading: () => <PageLoader />,
})
const StudentApp = dynamic(() => import('@/components/student'), {
  loading: () => <PageLoader />,
})
const AuthApp = dynamic(() => import('@/components/auth'), {
  loading: () => <PageLoader />,
})
const DigitalAI = dynamic(() => import('@/components/ai/digital-ai'), {
  loading: () => null,
})

function NotFound({ navigate }: { navigate: (to: string) => void }) {
  return (
    <div className="container-x flex min-h-[60vh] flex-col items-center justify-center gap-4 py-24 text-center">
      <p className="font-heading text-7xl font-extrabold text-gradient">404</p>
      <h1 className="font-heading text-2xl font-bold">Page not found</h1>
      <p className="max-w-md text-muted-foreground">
        The page you are looking for does not exist or has been moved.
      </p>
      <Button className="rounded-full" onClick={() => navigate('/')}>
        Back to Home
      </Button>
    </div>
  )
}

function Shell() {
  const { path, navigate } = useHashRoute()
  const { refresh } = useSession()
  const { settings, setupRequired, loading } = useSetupStatus()

  useEffect(() => {
    void refresh()
  }, [refresh])

  const view = useMemo(() => {
  if (path.startsWith('/admin')) return { kind: 'admin' as const }

  if (path.startsWith('/dashboard') || path.startsWith('/learn')) {
    return { kind: 'student' as const }
  }

  if (path === '/login' || path === '/register') {
    return { kind: 'auth' as const }
  }

  if (path === '/' || path === '') {
    return { kind: 'marketing' as const, subpath: '/' }
  }

  if (
    [
  '/about',
  '/services',
  '/ai-automation',
  '/courses',
  '/software',
  '/contact',
  '/portfolio',
  '/tools',
]
      .some((p) => path === p || path.startsWith(`${p}/`))
  ) {
    return { kind: 'marketing' as const, subpath: path }
  }

  return { kind: 'notfound' as const }
}, [path])
if (loading) return <PageLoader />
if (setupRequired) return <SetupScreen />

  return (
    <div className="flex min-h-screen flex-col">
      {view.kind === 'admin' ? (
        <RequireAdmin>
          <AdminApp subpath={path} />
        </RequireAdmin>
      ) : view.kind === 'student' ? (
        <RequireAuth>
          <StudentApp subpath={path} />
        </RequireAuth>
      ) : (
        <>
          <Header currentPath={path} />
          <main className="flex-1">
            {view.kind === 'auth' ? (
              <AuthApp subpath={path} />
            ) : view.kind === 'marketing' ? (
              <MarketingApp subpath={'subpath' in view ? view.subpath : '/'} />
            ) : (
              <NotFound navigate={navigate} />
            )}
          </main>
          <Footer />
        </>
      )}

      {/* Digital AI floating assistant — everywhere except the admin panel */}
      {view.kind !== 'admin' && settings.aiAssistant?.visible !== false ? <DigitalAI /> : null}
    </div>
  )
}

export default function AppShell() {
  return (
    <SettingsProvider>
      <Shell />
    </SettingsProvider>
  )
}
