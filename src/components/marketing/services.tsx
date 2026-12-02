'use client'

import { ArrowRight, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/shared/icon'
import { EmptyState } from '@/components/shared/ui-bits'
import { navigateTo } from '@/hooks/use-hash-route'
import { api } from '@/lib/client/api'
import { useSettings } from '@/lib/client/settings'
import type { AppSettings, Service } from '@/lib/types'
import { LoadError, PageHero, Reveal, ServiceGridSkeleton, useAsync } from './shared'

export function ServicesPage() {
  const { settings } = useSettings()
  const services = useAsync(() => api.services.list(), 'services-page')

  return (
    <>
      {settings.servicesPage.visible ? (
        <PageHero
          eyebrow={settings.servicesPage.eyebrow}
          title={settings.servicesPage.title}
          subtitle={settings.servicesPage.subtitle}
        />
      ) : null}

      <section className="section-y bg-background">
        <div className="container-x">
          {services.loading ? (
            <ServiceGridSkeleton count={6} />
          ) : services.error ? (
            <LoadError message={services.error} onRetry={services.retry} />
          ) : (services.data?.services.length ?? 0) === 0 ? (
            <EmptyState
              icon="Sparkles"
              title="No services published yet"
              description="Our service catalog is being prepared. Please check back soon, or contact us directly."
              action={
                <Button variant="outline" className="rounded-full" onClick={() => navigateTo('/contact')}>
                  Contact us
                </Button>
              }
            />
          ) : (
            <div className="grid gap-6 lg:grid-cols-3 sm:grid-cols-2">
              {services.data!.services.map((service: Service, i) => (
                <ServiceCard key={service.id} service={service} delay={i * 0.05} />
              ))}
            </div>
          )}
        </div>
      </section>

      <ProjectCta />
    </>
  )
}

function ServiceCard({ service, delay }: { service: Service; delay: number }) {
  return (
    <Reveal
      delay={delay}
      className="group flex h-full flex-col rounded-2xl border bg-card p-8 transition-all hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
          <Icon name={service.icon} className="h-6 w-6" />
        </div>
        {service.featured ? (
          <span className="rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            Popular
          </span>
        ) : null}
      </div>

      <h2 className="mt-5 font-heading text-xl font-bold tracking-tight">{service.title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{service.shortDescription}</p>

      <ul className="mt-6 space-y-2.5 border-t pt-6">
        {service.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2.5 text-sm">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="text-muted-foreground">{feature}</span>
          </li>
        ))}
      </ul>

      <div className="mt-auto pt-6">
        <button
          type="button"
          onClick={() => navigateTo('/contact')}
          className="-ml-2 inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-primary transition hover:bg-primary/10"
          aria-label={`Request ${service.title}`}
        >
          Request this service
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </button>
      </div>
    </Reveal>
  )
}

function ProjectCta() {
  return (
    <section className="pb-16 bg-background">
      <div className="container-x">
        <Reveal className="relative isolate overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/20 via-primary/10 to-transparent p-8 text-center shadow-lg shadow-primary/10 sm:p-12">
          <div
            aria-hidden="true"
            className="absolute -top-16 left-1/2 -z-10 h-48 w-[28rem] -translate-x-1/2 rounded-full bg-primary/20 blur-3xl"
          />
          <h2 className="mx-auto max-w-2xl font-heading text-3xl font-bold tracking-tight sm:text-4xl">
            Have a project in mind?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-base text-muted-foreground">
            Tell us about your goals and we will map the fastest route from idea to launch.
          </p>
          <Button size="lg" className="mt-7 h-11 rounded-full px-8" onClick={() => navigateTo('/contact')}>
            Discuss your project
            <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
          </Button>
        </Reveal>
      </div>
    </section>
  )
}
