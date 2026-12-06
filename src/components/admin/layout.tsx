'use client'

// Admin chrome: collapsible desktop sidebar + mobile top bar with Sheet drawer.

import { useState, type ReactNode } from 'react'
import {
  Award,
  Bot,
  CreditCard,
  ExternalLink,
  GraduationCap,
  Image as ImageIcon,
  LayoutDashboard,
  Layers,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Server,
  Settings,
  ShoppingBag,
  Wrench,
  Sparkles,
  Star,
  Users,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'
import { navigateTo } from '@/hooks/use-hash-route'
import { useSession } from '@/lib/client/session'
import { useSettings } from '@/lib/client/settings'
import { toastError, initials } from './bits'
import { cn } from '@/lib/utils'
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
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'

interface NavItem {
  label: string
  href: string
  icon: LucideIcon
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Dashboard',
    items: [{ label: 'Overview', href: '/admin', icon: LayoutDashboard }],
  },
  {
    title: 'Content',
    items: [
      { label: 'Services', href: '/admin/services', icon: Sparkles },
      { label: 'AI Automation', href: '/admin/ai-automation', icon: Bot },
      { label: 'Portfolio', href: '/admin/portfolio', icon: Layers },
      { label: 'Tools Management', href: '/admin/tools', icon: Wrench },
      { label: 'Courses', href: '/admin/courses', icon: GraduationCap },
      { label: 'Software Store', href: '/admin/software', icon: ShoppingBag },
      { label: 'Media', href: '/admin/media', icon: ImageIcon },
      { label: 'Testimonials', href: '/admin/testimonials', icon: Star },
      { label: 'FAQs', href: '/admin/faqs', icon: MessageSquare },
    ],
  },
  {
    title: 'People',
    items: [
      { label: 'Users', href: '/admin/users', icon: Users },
      { label: 'Enrollments', href: '/admin/enrollments', icon: UsersRound },
      { label: 'Certificates', href: '/admin/certificates', icon: Award },
    ],
  },
  {
    title: 'Sales',
    items: [
      { label: 'Payments', href: '/admin/payments', icon: CreditCard },
      { label: 'Software Requests', href: '/admin/software-requests', icon: ShoppingBag },
    ],
  },
  {
    title: 'Inbox',
    items: [
      { label: 'Messages', href: '/admin/messages', icon: Mail },
      { label: 'AI Inquiries', href: '/admin/ai-inquiries', icon: Bot },
    ],
  },
  {
    title: 'Configuration',
    items: [
      { label: 'Settings', href: '/admin/settings', icon: Settings },
      { label: 'System', href: '/admin/system', icon: Server },
    ],
  },
]

function isActive(href: string, subpath: string): boolean {
  if (href === '/admin') return subpath === '/admin' || subpath === '/admin/' || subpath === '/'
  return subpath === href || subpath.startsWith(`${href}/`)
}

function BrandMark({ collapsed, siteName }: { collapsed: boolean; siteName: string }) {
  return (
    <div className={cn('flex items-center gap-2.5 px-3 py-1', collapsed && 'justify-center px-0')}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <GraduationCap className="h-5 w-5" />
      </span>
      {!collapsed ? (
        <div className="min-w-0">
          <p className="truncate font-heading text-sm font-bold tracking-tight">{siteName}</p>
          <p className="truncate text-[11px] text-muted-foreground">Admin Panel</p>
        </div>
      ) : null}
    </div>
  )
}

function NavList({
  subpath,
  collapsed,
  onNavigate,
}: {
  subpath: string
  collapsed: boolean
  onNavigate?: () => void
}) {
  return (
    <nav className="flex-1 space-y-4 overflow-y-auto scrollbar-thin px-3 py-3" aria-label="Admin navigation">
      {NAV_GROUPS.map((group) => (
        <div key={group.title}>
          {!collapsed ? (
            <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {group.title}
            </p>
          ) : (
            <Separator className="mb-2" />
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = isActive(item.href, subpath)
              return (
                <li key={item.href}>
                  <button
                    type="button"
                    onClick={() => {
                      navigateTo(item.href)
                      onNavigate?.()
                    }}
                    title={collapsed ? item.label : undefined}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-full px-3 py-2 text-sm font-medium transition',
                      collapsed && 'justify-center px-0',
                      active
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    )}
                  >
                    <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {!collapsed ? <span className="truncate">{item.label}</span> : null}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}

function AdminUserMenu({ compact }: { compact?: boolean }) {
  const { user, logout } = useSession()
  const { settings } = useSettings()
  const siteName = settings?.branding?.siteName ?? 'Do Digitals'

  const handleSignOut = async () => {
    try {
      await logout()
      navigateTo('/')
    } catch (err) {
      toastError(err, 'Sign out failed')
    }
  }

  if (!user) return null
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            'flex w-full items-center gap-2.5 rounded-full border bg-card p-1.5 text-left transition hover:bg-muted',
            compact && 'w-9 justify-center border-0 bg-transparent p-0 hover:bg-transparent'
          )}
          aria-label="Account menu"
        >
          <Avatar className="h-8 w-8">
            {user.avatar ? <AvatarImage src={user.avatar} alt={user.name} /> : null}
            <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
              {initials(user.name)}
            </AvatarFallback>
          </Avatar>
          {!compact ? (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">{user.name}</p>
              <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
            </div>
          ) : null}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={compact ? 'end' : 'start'} side="top" className="w-56 rounded-2xl">
        <DropdownMenuLabel>
          <p className="text-sm font-semibold">{user.name}</p>
          <p className="text-xs font-normal text-muted-foreground">{user.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => navigateTo('/')}>
          <ExternalLink className="mr-2 h-4 w-4" /> View website
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => void handleSignOut()} className="text-red-600 focus:text-red-600">
          <LogOut className="mr-2 h-4 w-4" /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function SidebarFooterButtons({ collapsed }: { collapsed: boolean }) {
  return (
    <Button
      variant="outline"
      className={cn('w-full rounded-full', collapsed && 'px-0')}
      onClick={() => navigateTo('/')}
    >
      <ExternalLink className="h-4 w-4" />
      {!collapsed ? 'View website' : null}
    </Button>
  )
}

export function AdminLayout({ subpath, children }: { subpath: string; children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { settings } = useSettings()
  const siteName = settings?.branding?.siteName ?? 'Do Digitals'

  return (
    <div className="flex min-h-screen w-full bg-muted/40">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'sticky top-0 hidden h-screen shrink-0 flex-col border-r bg-card lg:flex',
          collapsed ? 'w-[76px]' : 'w-64',
          'transition-[width] duration-200'
        )}
      >
        <div className="flex items-center justify-between py-4 pr-2">
          <BrandMark collapsed={collapsed} siteName={siteName} />
          {!collapsed ? (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full text-muted-foreground"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </Button>
          ) : null}
        </div>
        {collapsed ? (
          <div className="px-3 pb-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full text-muted-foreground"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </Button>
          </div>
        ) : null}
        <NavList subpath={subpath} collapsed={collapsed} />
        <div className={cn('space-y-2 border-t p-3', collapsed && 'px-2')}>
          <SidebarFooterButtons collapsed={collapsed} />
          <AdminUserMenu />
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-2 border-b bg-background/95 px-4 backdrop-blur lg:hidden">
          <div className="flex items-center gap-2">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" className="rounded-full" aria-label="Open menu">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="flex w-72 flex-col gap-0 p-0">
                <SheetHeader className="border-b px-4 py-4 text-left">
                  <SheetTitle className="font-heading">{siteName}</SheetTitle>
                  <SheetDescription>Admin control panel</SheetDescription>
                </SheetHeader>
                <NavList subpath={subpath} collapsed={false} onNavigate={() => setMobileOpen(false)} />
                <div className="space-y-2 border-t p-3">
                  <SidebarFooterButtons collapsed={false} />
                  <AdminUserMenu />
                </div>
              </SheetContent>
            </Sheet>
            <BrandMark collapsed={false} siteName={siteName} />
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="rounded-full" onClick={() => navigateTo('/')}>
              <ExternalLink className="mr-1 h-4 w-4" /> Site
            </Button>
            <AdminUserMenu compact />
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  )
}

export default AdminLayout
