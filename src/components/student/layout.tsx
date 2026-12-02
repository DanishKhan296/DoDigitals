'use client'

import { motion } from 'framer-motion'
import { Award, BookOpen, LayoutDashboard, LogOut, Package, UserRound, Wallet, type LucideIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useSession } from '@/lib/client/session'
import { useSettings } from '@/lib/client/settings'
import { navigateTo } from '@/hooks/use-hash-route'
import { cn } from '@/lib/utils'
import type { SafeUser } from '@/lib/types'

// ─── Helpers ─────────────────────────────────────────────────────────────────

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

interface NavItem {
  label: string
  href: string
  icon: LucideIcon
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { label: 'My Courses', href: '/dashboard/courses', icon: BookOpen },
  { label: 'Certificates', href: '/dashboard/certificates', icon: Award },
  { label: 'My Software', href: '/dashboard/software', icon: Package },
  { label: 'Payments', href: '/dashboard/payments', icon: Wallet },
  { label: 'Profile', href: '/dashboard/profile', icon: UserRound },
]

function isActiveNav(item: NavItem, subpath: string): boolean {
  return item.href === '/dashboard' ? subpath === '/dashboard' : subpath.startsWith(item.href)
}

// ─── Top bar ─────────────────────────────────────────────────────────────────

export function StudentTopBar() {
  const { user, logout } = useSession()
  const { settings } = useSettings()

  async function signOut() {
    try {
      await logout()
      toast.success('Signed out — see you soon.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    }
    navigateTo('/')
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <button
          type="button"
          onClick={() => navigateTo('/')}
          aria-label="Back to home"
          className="flex min-h-11 items-center gap-2.5 rounded-full px-3 transition-colors hover:bg-muted"
        >
          <span className="h-2.5 w-2.5 rounded-full bg-primary" aria-hidden="true" />
          <span className="font-heading text-lg font-bold tracking-tight">
            {settings.branding.siteName}
          </span>
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <Button
            variant="ghost"
            className="min-h-11 rounded-full px-4"
            onClick={() => navigateTo('/courses')}
          >
            Browse courses
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Open account menu"
                className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Avatar className="h-10 w-10 border">
                  {user?.avatar ? <AvatarImage src={user.avatar} alt={user?.name ?? 'Your avatar'} /> : null}
                  <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                    {initialsOf(user?.name ?? '')}
                  </AvatarFallback>
                </Avatar>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuLabel className="max-w-full">
                <p className="truncate text-sm font-medium">{user?.name ?? 'Account'}</p>
                <p className="truncate text-xs font-normal text-muted-foreground">{user?.email ?? ''}</p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={signOut}
                className="text-destructive focus:text-destructive"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}

// ─── Desktop sidebar ─────────────────────────────────────────────────────────

function SidebarNav({ subpath }: { subpath: string }) {
  return (
    <nav aria-label="Dashboard sections" className="sticky top-24 flex flex-col gap-1">
      {NAV_ITEMS.map((item) => {
        const active = isActiveNav(item, subpath)
        return (
          <button
            key={item.href}
            type="button"
            onClick={() => navigateTo(item.href)}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex min-h-11 items-center gap-3 rounded-full px-4 text-sm transition-colors',
              active
                ? 'bg-primary/10 font-medium text-primary'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
          >
            <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {item.label}
          </button>
        )
      })}
    </nav>
  )
}

// ─── Mobile tab bar ──────────────────────────────────────────────────────────

function MobileTabs({ subpath }: { subpath: string }) {
  return (
    <div
      role="tablist"
      aria-label="Dashboard sections"
      className="scrollbar-thin mb-6 flex gap-2 overflow-x-auto pb-1 lg:hidden"
    >
      {NAV_ITEMS.map((item) => {
        const active = isActiveNav(item, subpath)
        return (
          <button
            key={item.href}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => navigateTo(item.href)}
            className={cn(
              'flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm transition-colors',
              active
                ? 'bg-primary font-medium text-primary-foreground'
                : 'border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
          >
            <item.icon className="h-4 w-4" aria-hidden="true" />
            {item.label}
          </button>
        )
      })}
    </div>
  )
}

// ─── Layout ──────────────────────────────────────────────────────────────────

export function StudentLayout({
  subpath,
  user,
  children,
}: {
  subpath: string
  user: SafeUser
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <StudentTopBar key={user.id} />
      <div className="mx-auto flex w-full max-w-6xl flex-1 gap-8 px-4 py-8 sm:px-6">
        <aside className="hidden w-56 shrink-0 lg:block">
          <SidebarNav subpath={subpath} />
        </aside>
        <div className="min-w-0 max-w-5xl flex-1">
          <MobileTabs subpath={subpath} />
          <main>
            <motion.div
              key={subpath}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
            >
              {children}
            </motion.div>
          </main>
        </div>
      </div>
    </div>
  )
}
