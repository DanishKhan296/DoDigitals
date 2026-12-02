'use client'

import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { Code2, Rocket, ShieldCheck } from 'lucide-react'
import LoginForm from './login-form'
import RegisterForm from './register-form'
import { useSession } from '@/lib/client/session'
import { useSettings } from '@/lib/client/settings'
import { navigateTo } from '@/hooks/use-hash-route'
import { PageLoader } from '@/components/shared/ui-bits'

const BENEFITS = [
  {
    icon: Code2,
    title: 'Taught by working professionals',
    text: 'Learn from the same team that designs, builds and ships real client work every day.',
  },
  {
    icon: Rocket,
    title: 'Project-based curriculum',
    text: 'Practice with real briefs, templates and personal feedback — not passive lectures.',
  },
  {
    icon: ShieldCheck,
    title: 'Certificates and career support',
    text: 'Finish with a portfolio, a certificate and guidance to land your first clients.',
  },
] as const

export default function AuthApp({ subpath }: { subpath: string }) {
  const { user, ready } = useSession()
  const { settings } = useSettings()
  const siteName = settings.branding.siteName
  const tagline = settings.branding.tagline

  // AuthApp is mounted for guests only — bounce signed-in users to their app.
  useEffect(() => {
    if (ready && user) navigateTo(user.role === 'admin' ? '/admin' : '/dashboard')
  }, [ready, user])

  if (!ready || user) return <PageLoader />

  const isRegister = subpath === '/register'

  return (
    <section className="grid w-full lg:min-h-[calc(100vh-4rem)] lg:grid-cols-2" aria-label="Sign in or create an account">
      {/* Left brand panel (desktop only) */}
      <div className="relative hidden overflow-hidden border-r bg-grid bg-gradient-to-br from-primary/15 via-transparent to-transparent lg:flex lg:flex-col lg:justify-center">
        <div className="relative z-10 max-w-xl px-12 py-16 xl:px-20">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
              {siteName} Academy
            </span>
            <h1 className="mt-6 font-heading text-4xl font-bold leading-tight tracking-tight xl:text-5xl">
              {tagline}
            </h1>
            <p className="mt-4 text-base leading-7 text-muted-foreground">
              One account for the whole experience — free courses, premium academies,
              your progress and payments, all in one personal dashboard.
            </p>
          </motion.div>

          <ul className="mt-10 space-y-5">
            {BENEFITS.map((benefit, index) => (
              <motion.li
                key={benefit.title}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.12 * (index + 1) }}
                className="flex items-start gap-3.5"
              >
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-primary/25 bg-primary/10">
                  <benefit.icon className="h-5 w-5 text-primary" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-semibold">{benefit.title}</p>
                  <p className="mt-0.5 text-sm leading-6 text-muted-foreground">{benefit.text}</p>
                </div>
              </motion.li>
            ))}
          </ul>

          <motion.figure
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.5 }}
            className="mt-12 rounded-2xl border bg-card/70 p-5 shadow-lg shadow-primary/10"
          >
            <blockquote className="text-sm italic leading-6 text-foreground">
              “The skills course here paid for itself within the first month of freelancing.”
            </blockquote>
            <figcaption className="mt-2 text-xs text-muted-foreground">
              Ayesha K. — Freelance Designer
            </figcaption>
            <p className="mt-3 border-t pt-3 text-xs text-muted-foreground">
              Join 1,200+ students already learning at {siteName}.
            </p>
          </motion.figure>
        </div>
      </div>

      {/* Right form side */}
      <div className="flex items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="w-full max-w-md">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            {isRegister ? <RegisterForm /> : <LoginForm />}
          </motion.div>
          <p className="mt-6 text-center text-xs leading-5 text-muted-foreground">
            By continuing you agree to our Terms and Privacy Policy.
          </p>
        </div>
      </div>
    </section>
  )
}
