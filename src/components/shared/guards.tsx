'use client'

import { useEffect } from 'react'
import { Lock, ShieldAlert } from 'lucide-react'
import { useSession } from '@/lib/client/session'
import { navigateTo } from '@/hooks/use-hash-route'
import { EmptyState, PageLoader } from './ui-bits'
import { Button } from '@/components/ui/button'

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, ready } = useSession()

  useEffect(() => {
    if (ready && !user) navigateTo('/login')
  }, [ready, user])

  if (!ready) return <PageLoader />
  if (!user) {
    return (
      <div className="container-x py-24">
        <EmptyState
          icon="ShieldAlert"
          title="Sign in required"
          description="Please sign in to access your dashboard."
          action={
            <Button onClick={() => navigateTo('/login')} className="rounded-full">
              <Lock className="h-4 w-4" /> Sign in
            </Button>
          }
        />
      </div>
    )
  }
  return <>{children}</>
}

export function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { user, ready } = useSession()

  useEffect(() => {
    if (ready && (!user || user.role !== 'admin')) navigateTo('/login')
  }, [ready, user])

  if (!ready) return <PageLoader />
  if (!user || user.role !== 'admin') {
    return (
      <div className="container-x py-24">
        <EmptyState
          icon="ShieldAlert"
          title="Administrator access required"
          description="Sign in with an administrator account to open the control panel."
          action={
            <Button onClick={() => navigateTo('/login')} className="rounded-full">
              <Lock className="h-4 w-4" /> Admin sign in
            </Button>
          }
        />
      </div>
    )
  }
  return <>{children}</>
}
