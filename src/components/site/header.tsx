'use client'

import { useEffect, useState } from 'react'
import { useTheme } from 'next-themes'
import { ChevronDown, LayoutDashboard, LayoutGrid, LogOut, Menu, Moon, Shield, Sun, UserRound } from 'lucide-react'
import { navigateTo } from '@/hooks/use-hash-route'
import { useSession } from '@/lib/client/session'
import { useSettings } from '@/lib/client/settings'
import { Logo } from './logo'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  // next-themes resolves the theme on the client; avoid hydration mismatch by
  // only rendering the active icon after the first render completes.
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true))
    return () => cancelAnimationFrame(id)
  }, [])

  return (
    <Button
      variant="ghost"
      size="icon"
      className="rounded-full"
      aria-label="Toggle dark mode"
      onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
    >
      {mounted && resolvedTheme === 'dark' ? (
        <Sun className="h-5 w-5" />
      ) : (
        <Moon className="h-5 w-5" />
      )}
    </Button>
  )
}

export function Header({ currentPath }: { currentPath: string }) {
  const { settings } = useSettings()
  const { user, logout } = useSession()
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const links = (settings.nav?.links ?? []).filter((l) => l.visible)
  const isActive = (href: string) =>
    href === '/' ? currentPath === '/' || currentPath === '' : currentPath.startsWith(href)

  const go = (href: string) => {
    navigateTo(href)
    setMobileOpen(false)
  }

  return (
    <header
      className={cn(
        'sticky top-0 z-50 w-full border-b transition-all duration-300',
        scrolled ? 'glass border-border/80 shadow-sm' : 'border-transparent bg-transparent'
      )}
    >
      <div className="container-x flex h-16 items-center justify-between gap-4">
        <div className="shrink-0 [&_*]:shrink-0">
  <Logo onClick={() => go('/')} />
</div>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {links.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => go(link.href)}
              className={cn(
                'rounded-full px-4 py-2 text-sm font-medium transition-colors',
                isActive(link.href)
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              {link.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-2 rounded-full pr-3" aria-label="Account menu">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary font-heading text-xs font-bold text-primary-foreground">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="hidden max-w-28 truncate text-sm sm:block">{user.name.split(' ')[0]}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel>
                  <p className="text-sm font-semibold">{user.name}</p>
                  <p className="truncate text-xs font-normal text-muted-foreground">{user.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => go('/dashboard')}>
                  <LayoutDashboard className="mr-2 h-4 w-4" /> My Dashboard
                </DropdownMenuItem>
                {user.role === 'admin' ? (
                  <DropdownMenuItem onClick={() => go('/admin')}>
                    <Shield className="mr-2 h-4 w-4" /> Admin Panel
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuItem onClick={() => go('/dashboard/profile')}>
                  <UserRound className="mr-2 h-4 w-4" /> Profile Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={async () => {
                    await logout()
                    go('/')
                  }}
                >
                  <LogOut className="mr-2 h-4 w-4" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Button variant="ghost" className="rounded-full" onClick={() => go('/login')}>
                Sign in
              </Button>
              <Button className="rounded-full" onClick={() => go('/register')}>
                {settings.nav?.cta?.label || 'Get Started'}
              </Button>
            </div>
          )}

          {/* Mobile menu */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full lg:hidden" aria-label="Open menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetTitle className="flex items-center px-1">
                <Logo onClick={() => go('/')} />
              </SheetTitle>
              <nav className="mt-4 flex flex-col gap-1 px-1" aria-label="Mobile">
                {links.map((link) => (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => go(link.href)}
                    className={cn(
                      'flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition',
                      isActive(link.href) ? 'bg-primary/10 text-primary' : 'hover:bg-muted'
                    )}
                  >
                    {link.label}
                    <LayoutGrid className="h-4 w-4 opacity-40" />
                  </button>
                ))}
                <div className="mt-4 border-t pt-4">
                  {user ? (
                    <>
                      <button
                        type="button"
                        onClick={() => go(user.role === 'admin' ? '/admin' : '/dashboard')}
                        className="flex w-full items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium hover:bg-muted"
                      >
                        <LayoutDashboard className="h-4 w-4" />
                        {user.role === 'admin' ? 'Admin Panel' : 'My Dashboard'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await logout()
                          go('/')
                          setMobileOpen(false)
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-destructive hover:bg-destructive/10"
                      >
                        <LogOut className="h-4 w-4" /> Sign out
                      </button>
                    </>
                  ) : (
                    <div className="flex flex-col gap-2">
                      <Button className="rounded-full" onClick={() => go('/register')}>
                        Create account
                      </Button>
                      <Button variant="outline" className="rounded-full" onClick={() => go('/login')}>
                        Sign in
                      </Button>
                    </div>
                  )}
                </div>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
