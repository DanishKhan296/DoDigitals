'use client'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/shared/icon'
import { ArrowRight, Target } from 'lucide-react'
import { navigateTo } from '@/hooks/use-hash-route'
import { useSettings } from '@/lib/client/settings'
import type { AppSettings, TeamItem } from '@/lib/types'
import { ImageOrThumb, PageHero, Reveal } from './shared'

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('')
}

export function AboutPage() {
  const { settings } = useSettings()
  const about = settings.about

  return (
    <>
      <PageHero title={about.heroTitle} subtitle={about.heroSubtitle} />

      {/* Intro */}
      <section className="section-y bg-background">
        <div className="container-x">
          <Reveal>
            <p className="mx-auto max-w-3xl text-center text-lg leading-relaxed text-muted-foreground sm:text-xl">
              {about.intro}
            </p>
          </Reveal>
        </div>
      </section>

      {/* Story + image */}
      <section className="relative overflow-hidden border-y bg-muted/40">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-dots opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_25%,transparent_70%)]"
        />
        <div className="container-x relative grid items-center gap-12 py-16 sm:py-20 lg:grid-cols-2 lg:gap-16">
          <div>
            <Reveal>
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
                Our story
              </span>
              <p className="mt-5 whitespace-pre-line text-base leading-relaxed text-muted-foreground sm:text-lg">
                {about.story}
              </p>
            </Reveal>
          </div>
          <Reveal delay={0.1} className="relative isolate">
            <div
              aria-hidden="true"
              className="absolute -bottom-8 -right-8 -z-10 h-44 w-44 rounded-full bg-primary/15 blur-3xl"
            />
            <ImageOrThumb
              src={about.image}
              alt="The Do Digitals team at work"
              className="aspect-[4/3] w-full rounded-3xl border object-cover shadow-xl shadow-primary/10"
            />
          </Reveal>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="section-y bg-background">
        <div className="container-x grid gap-6 lg:grid-cols-2">
          {[about.mission, about.vision].map((item, i) => (
            <Reveal
              key={item.title}
              delay={i * 0.05}
              className="relative flex flex-col gap-4 overflow-hidden rounded-3xl border bg-card p-8 transition-all hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10 sm:p-10"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-14 -top-14 h-40 w-40 rounded-full bg-primary/10 blur-2xl"
              />
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Icon name={item.icon} className="h-6 w-6" />
              </div>
              <h2 className="font-heading text-2xl font-bold tracking-tight">{item.title}</h2>
              <p className="text-base leading-relaxed text-muted-foreground">{item.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Values */}
      {about.values.length > 0 ? (
        <section className="border-y bg-muted/40">
          <div className="container-x section-y">
            <Reveal className="mx-auto max-w-2xl text-center">
              <h2 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">What we stand for</h2>
              <p className="mt-3 text-base text-muted-foreground sm:text-lg">
                The principles behind every project we ship and every course we teach.
              </p>
            </Reveal>
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {about.values.map((value, i) => (
                <Reveal
                  key={value.id}
                  delay={i * 0.05}
                  className="rounded-2xl border bg-card p-6 transition-all hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon name={value.icon} className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-heading text-lg font-semibold">{value.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{value.description}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Team */}
      {about.team.length > 0 ? (
        <section className="section-y bg-background">
          <div className="container-x">
            <Reveal className="mx-auto max-w-2xl text-center">
              <h2 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">Meet the team</h2>
              <p className="mt-3 text-base text-muted-foreground sm:text-lg">
                Practitioners who build for clients by day and teach by design.
              </p>
            </Reveal>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {about.team.map((member: TeamItem, i) => (
                <Reveal
                  key={member.id}
                  delay={i * 0.05}
                  className="flex h-full flex-col items-center rounded-2xl border bg-card p-6 text-center transition-all hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10"
                >
                  <Avatar className="h-20 w-20 border-2 border-primary/20">
                    {member.photo ? <AvatarImage src={member.photo} alt={member.name} /> : null}
                    <AvatarFallback className="bg-primary/10 font-heading text-xl font-bold text-primary">
                      {initials(member.name)}
                    </AvatarFallback>
                  </Avatar>
                  <h3 className="mt-4 font-heading text-lg font-semibold">{member.name}</h3>
                  <p className="mt-1 text-sm font-medium text-primary">{member.role}</p>
                  {member.bio ? (
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{member.bio}</p>
                  ) : null}
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* CTA */}
      <section className="border-t bg-muted/40">
        <div className="container-x flex flex-col items-center gap-5 py-12 text-center sm:py-14">
          <Reveal className="flex flex-col items-center gap-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Target className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="max-w-xl font-heading text-2xl font-bold tracking-tight sm:text-3xl">
              Want to work with us or learn from us?
            </h2>
            <Button className="h-11 rounded-full px-7" onClick={() => navigateTo('/contact')}>
              Get in touch
              <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
            </Button>
          </Reveal>
        </div>
      </section>
    </>
  )
}
