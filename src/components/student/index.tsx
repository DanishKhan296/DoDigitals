'use client'

import { useSession } from '@/lib/client/session'
import { navigateTo } from '@/hooks/use-hash-route'
import { Button } from '@/components/ui/button'
import { EmptyState, PageLoader } from '@/components/shared/ui-bits'
import { StudentLayout, StudentTopBar } from './layout'
import Overview from './overview'
import MyCourses from './my-courses'
import MySoftware from './my-software'
import Certificates from './certificates'
import Payments from './payments'
import Profile from './profile'
import LearnView from './learn'

export default function StudentApp({ subpath }: { subpath: string }) {
  const { user } = useSession()

  // RequireAuth guarantees a signed-in user; keep a safe loader while transitioning.
  if (!user) return <PageLoader />

  // ── Course player: full-width immersive route ──
  if (subpath.startsWith('/learn')) {
    const courseId = subpath.split('/')[2] ?? ''
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <StudentTopBar />
        <main className="flex-1">
          {courseId ? (
            <LearnView key={courseId} courseId={courseId} />
          ) : (
            <div className="mx-auto max-w-2xl px-4 py-16">
              <EmptyState
                icon="Search"
                title="Course not found"
                description="The course you are looking for does not exist or has been removed."
                action={
                  <Button className="rounded-full" onClick={() => navigateTo('/dashboard')}>
                    Back to dashboard
                  </Button>
                }
              />
            </div>
          )}
        </main>
      </div>
    )
  }

  // ── Dashboard views ──
  let view = <Overview />
  if (subpath.startsWith('/dashboard/courses')) view = <MyCourses />
  else if (subpath.startsWith('/dashboard/certificates')) view = <Certificates />
  else if (subpath.startsWith('/dashboard/software')) view = <MySoftware />
  else if (subpath.startsWith('/dashboard/payments')) view = <Payments />
  else if (subpath.startsWith('/dashboard/profile')) view = <Profile />

  return (
    <StudentLayout subpath={subpath} user={user}>
      {view}
    </StudentLayout>
  )
}
