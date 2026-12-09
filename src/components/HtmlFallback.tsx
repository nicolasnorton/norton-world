import {
  AlertCircle,
  ArrowUpRight,
  Bot,
  Compass,
  Expand,
  Gamepad2,
  MessageCircle,
  Moon,
  Sun,
  X,
} from 'lucide-react'
import { Suspense, lazy, useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { AI_AUTOMATION_PILLARS, ALLOWED_PROJECTS, ZONES, type ProjectItem } from '../data/worldData'
import { getWhatsAppUrl } from '../lib/whatsappLink'
import { isMockModeEnabled, submitWorldContact } from '../lib/worldContactApi'
import { NortonLogo } from './NortonLogo'

const LazyHtmlLandingCanvas = lazy(() =>
  import('./HtmlLandingCanvas').then((mod) => ({ default: mod.HtmlLandingCanvas }))
)
const LazyHtmlAmbientParticles = lazy(() =>
  import('./HtmlAmbientParticles').then((mod) => ({ default: mod.HtmlAmbientParticles }))
)

interface HtmlFallbackProps {
  onEnter3D: () => void
  reducedMotion: boolean
}

type FilterKind = 'all' | 'client' | 'demo'
type ThemeMode = 'light' | 'dark'
type SectionId = 'html-ai' | 'html-work' | 'html-services' | 'html-contact'

export function HtmlFallback({ onEnter3D, reducedMotion }: HtmlFallbackProps) {
  const mockMode = isMockModeEnabled()
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return 'dark'
    return window.localStorage.getItem('norton-html-theme') === 'light' ? 'light' : 'dark'
  })
  const [activeSection, setActiveSection] = useState<SectionId | null>(null)
  const [filter, setFilter] = useState<FilterKind>('all')
  const [activePreview, setActivePreview] = useState<ProjectItem | null>(null)
  const [failedIframes, setFailedIframes] = useState<Record<string, boolean>>({})
  const previewDialogRef = useRef<HTMLDialogElement>(null)
  const progressRef = useRef<HTMLDivElement>(null)
  const contactHeadingId = useId()
  const emailHintId = useId()

  // Contact form state
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [company, setCompany] = useState('')
  const [need, setNeed] = useState('AI Automation & CRM Pipeline')
  const [honeypot, setHoneypot] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submittedId, setSubmittedId] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [liveAnnouncement, setLiveAnnouncement] = useState('')
  const [invalidFields, setInvalidFields] = useState<Record<string, boolean>>({})

  useEffect(() => {
    try {
      window.localStorage.setItem('norton-html-theme', theme)
    } catch {
      // Ignore storage errors in private browsing
    }
  }, [theme])

  // Active nav scroll-spy using IntersectionObserver
  useEffect(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return
    const ids: SectionId[] = ['html-ai', 'html-work', 'html-services', 'html-contact']
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id as SectionId)
          }
        }
      },
      { rootMargin: '-32% 0px -55% 0px', threshold: 0.05 }
    )
    ids.forEach((id) => {
      const el = document.getElementById(id)
      if (el) obs.observe(el)
    })
    return () => obs.disconnect()
  }, [])

  // Progressive-enhancement fallback for browsers without native animation-timeline: scroll()
  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') return
    if (CSS.supports('animation-timeline', 'scroll()')) return

    const onScroll = () => {
      if (!progressRef.current) return
      const scrollable = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      const ratio = Math.min(1, Math.max(0, window.scrollY / scrollable))
      progressRef.current.style.transform = `scaleX(${ratio})`
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [reducedMotion])

  // Sync native <dialog> for high-res project preview inspection
  useEffect(() => {
    const dlg = previewDialogRef.current
    if (!dlg) return
    if (activePreview && !dlg.open) {
      dlg.showModal()
    } else if (!activePreview && dlg.open) {
      dlg.close()
    }
  }, [activePreview])

  function fillExample() {
    setName('Morgan Reyes (example data)')
    setEmail('morgan.reyes@example.com')
    setCompany('Example US SMB (example data)')
    setNeed('GoHighLevel CRM & AI receptionist (example data)')
    setErrorMsg(null)
    setInvalidFields({})
    setLiveAnnouncement('Filled form with example contact data.')
  }

  function handleFieldBlur(field: string, label: string, el: HTMLInputElement) {
    const isInvalid = !el.validity.valid
    setInvalidFields((prev) => ({ ...prev, [field]: isInvalid }))
    if (isInvalid) {
      setLiveAnnouncement(`${label}: ${el.validationMessage}`)
    }
  }

  function handleFieldChange(field: string, el: HTMLInputElement, setter: (v: string) => void) {
    setter(el.value)
    if (invalidFields[field] && el.validity.valid) {
      setInvalidFields((prev) => ({ ...prev, [field]: false }))
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (submitting) return
    setErrorMsg(null)

    const form = e.currentTarget
    if (!form.checkValidity()) {
      const firstInvalid = form.querySelector<HTMLInputElement>(':invalid')
      if (firstInvalid?.name) {
        setInvalidFields((prev) => ({ ...prev, [firstInvalid.name]: true }))
      }
      firstInvalid?.focus()
      setErrorMsg('Please complete all highlighted fields before sending.')
      return
    }

    setSubmitting(true)
    const res = await submitWorldContact({
      name: name.trim(),
      email: email.trim(),
      company: company.trim(),
      need: need.trim(),
      source: 'norton_world_html',
      honeypot,
    })
    setSubmitting(false)

    if (!res.ok) {
      setErrorMsg(res.error ?? 'Unable to submit your inquiry right now.')
      return
    }
    setSubmittedId(res.ghl_contact_id ?? 'submitted')
    setLiveAnnouncement('Inquiry sent successfully.')
  }

  const serviceZones = ZONES.filter((z) => z.id !== 'courtyard' && z.id !== 'dock')
  const filteredProjects = ALLOWED_PROJECTS.filter((proj) => {
    if (filter === 'client') return !proj.isDemo
    if (filter === 'demo') return proj.isDemo
    return true
  })

  const clientCount = ALLOWED_PROJECTS.filter((p) => !p.isDemo).length
  const demoCount = ALLOWED_PROJECTS.filter((p) => p.isDemo).length

  return (
    <div
      data-theme={theme}
      className="html-portfolio wireframe-grid-bg relative min-h-screen overflow-x-clip transition-colors duration-200"
      style={{ backgroundColor: 'var(--hp-bg)', color: 'var(--hp-ink)' }}
    >
      {/* Top Hairline Scroll Progress Bar */}
      <div id="html-scroll-progress" ref={progressRef} aria-hidden="true" />

      {/* Full-Viewport Ambient Three.js Particle Field */}
      <Suspense fallback={null}>
        <LazyHtmlAmbientParticles reducedMotion={reducedMotion} theme={theme} />
      </Suspense>

      {/* Screen-reader polite validation & status announcer */}
      <div className="visually-hidden" aria-live="polite">
        {liveAnnouncement}
      </div>

      <a
        href="#hero-heading"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:font-semibold focus:rounded-lg"
        style={{ backgroundColor: 'var(--hp-accent)', color: 'var(--hp-accent-ink)' }}
      >
        Skip to content
      </a>

      {/* Clean Sticky Architectural Header */}
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-xl transition-colors duration-200"
        style={{ backgroundColor: 'var(--hp-header)', borderColor: 'var(--hp-border)' }}
      >
        <div className="max-w-6xl mx-auto px-5 py-3.5 flex items-center justify-between gap-3">
          <a href="#top" className="hover:opacity-85 transition-opacity shrink-0">
            <NortonLogo compact size="md" />
          </a>

          <nav className="flex items-center gap-3 sm:gap-5 text-xs sm:text-sm" aria-label="Primary navigation">
            <a
              href="#html-ai"
              className="hidden md:inline-block py-1 transition-colors border-b-2"
              style={{
                color: activeSection === 'html-ai' ? 'var(--hp-ink)' : 'var(--hp-muted)',
                borderColor: activeSection === 'html-ai' ? 'var(--hp-teal)' : 'transparent',
              }}
            >
              AI Automation
            </a>
            <a
              href="#html-work"
              className="hidden sm:inline-block py-1 transition-colors border-b-2"
              style={{
                color: activeSection === 'html-work' ? 'var(--hp-ink)' : 'var(--hp-muted)',
                borderColor: activeSection === 'html-work' ? 'var(--hp-accent)' : 'transparent',
              }}
            >
              Work
            </a>
            <a
              href="#html-services"
              className="hidden sm:inline-block py-1 transition-colors border-b-2"
              style={{
                color: activeSection === 'html-services' ? 'var(--hp-ink)' : 'var(--hp-muted)',
                borderColor: activeSection === 'html-services' ? 'var(--hp-accent)' : 'transparent',
              }}
            >
              Systems
            </a>
            <a
              href="#html-contact"
              className="hidden sm:inline-block py-1 transition-colors border-b-2"
              style={{
                color: activeSection === 'html-contact' ? 'var(--hp-ink)' : 'var(--hp-muted)',
                borderColor: activeSection === 'html-contact' ? 'var(--hp-accent)' : 'transparent',
              }}
            >
              Contact
            </a>

            <button
              type="button"
              onClick={() => setTheme((cur) => (cur === 'light' ? 'dark' : 'light'))}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              title={theme === 'light' ? 'Dark mode' : 'Light mode'}
              className="p-2 rounded-[2px] border cursor-pointer transition-colors"
              style={{
                backgroundColor: 'var(--hp-elevated)',
                borderColor: 'var(--hp-border)',
                color: 'var(--hp-ink)',
              }}
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-[#10B981]" />}
            </button>

            <button
              type="button"
              onClick={onEnter3D}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-[2px] font-medium text-[12px] uppercase tracking-[0.08em] cursor-pointer hover:brightness-110 transition"
              style={{
                backgroundColor: 'var(--hp-accent)',
                color: 'var(--hp-accent-ink)',
                fontFamily: 'var(--font-mono)',
              }}
            >
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{reducedMotion ? '3D_PLANET' : 'DRIVE_3D_PLANET'}</span>
            </button>
          </nav>
        </div>
      </header>

      <main id="top" className="relative z-10 max-w-6xl mx-auto px-5 pb-24 space-y-24 sm:space-y-28">
        {/* 01 // The Procedural Wireframe Asymmetric Hero */}
        <section className="pt-10 sm:pt-16 pb-4 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <p
              className="text-xs font-medium uppercase tracking-[0.08em]"
              style={{ color: 'var(--hp-teal)', fontFamily: 'var(--font-mono)' }}
            >
              01 // AI_AUTOMATION · WEB_ENGINEERING · CRM · $50/HR
            </p>

            <h1
              id="hero-heading"
              tabIndex={-1}
              className="text-[clamp(2.2rem,3.8vw,3.5rem)] font-semibold tracking-[-0.03em] leading-[1.08]"
            >
              AI automation systems, websites, and CRM pipelines that turn clicks into booked work.
            </h1>

            <p className="max-w-[56ch] text-base leading-[1.6]" style={{ color: 'var(--hp-secondary)' }}>
              I architect autonomous AI lead qualification, 24/7 grounded receptionists, n8n/Make workflows, and fast
              React websites wired straight into GoHighLevel, HubSpot, and paid media tracking.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href="#html-ai"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[2px] font-medium text-[12px] uppercase tracking-[0.08em] text-[#090A0F] transition-colors whitespace-nowrap hover:brightness-110"
                style={{
                  backgroundColor: 'var(--hp-teal)',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                <Bot className="w-4 h-4" aria-hidden="true" />
                <span>AI_AUTOMATION</span>
              </a>

              <button
                type="button"
                onClick={onEnter3D}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[2px] font-medium text-[12px] uppercase tracking-[0.08em] cursor-pointer hover:brightness-110 transition whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--hp-accent)',
                  color: 'var(--hp-accent-ink)',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                <Gamepad2 className="w-4 h-4" aria-hidden="true" />
                <span>DRIVE_3D_PLANET</span>
              </button>

              <a
                href={getWhatsAppUrl('Hi Nicolas, I explored your portfolio and want to discuss AI automation or a project.')}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[2px] border text-[12px] uppercase tracking-[0.08em] font-medium transition-colors whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--hp-elevated)',
                  borderColor: 'var(--hp-border)',
                  color: 'var(--hp-ink)',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>WHATSAPP_CHAT</span>
              </a>
            </div>

            {/* Tabular Telemetry Metric Strip */}
            <div
              className="pt-6 border-t grid grid-cols-3 gap-4 max-w-xl"
              style={{ borderColor: 'var(--hp-border)' }}
            >
              <div>
                <div
                  className="text-lg sm:text-xl font-medium tabular-nums"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  0{clientCount}
                </div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--hp-muted)' }}>
                  Shipped client sites
                </div>
              </div>
              <div>
                <div
                  className="text-lg sm:text-xl font-medium tabular-nums"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  0{demoCount}
                </div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--hp-muted)' }}>
                  System sandboxes
                </div>
              </div>
              <div>
                <div
                  className="text-lg sm:text-xl font-medium tabular-nums"
                  style={{ fontFamily: 'var(--font-mono)', color: 'var(--hp-teal)' }}
                >
                  $50/hr
                </div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--hp-muted)' }}>
                  Direct, zero retainer
                </div>
              </div>
            </div>
          </div>

          {/* Interactive 3D Planet Telemetry Stage */}
          <div className="lg:col-span-5">
            <div
              className="relative rounded-[2px] border overflow-hidden"
              style={{
                backgroundColor: 'var(--hp-elevated)',
                borderColor: 'var(--hp-border)',
                boxShadow: 'var(--hp-shadow)',
              }}
            >
              <div
                className="px-4 py-3 border-b flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.08em]"
                style={{
                  borderColor: 'var(--hp-border)',
                  color: 'var(--hp-muted)',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                <span className="font-medium flex items-center gap-2" style={{ color: 'var(--hp-ink)' }}>
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--hp-teal)' }} />
                  THREEJS_PLANET_ORB
                </span>
                <span>5_CONTINENTS</span>
              </div>

              <div
                className="relative h-[320px] sm:h-[360px]"
                style={{
                  background:
                    theme === 'light'
                      ? 'radial-gradient(circle at 50% 45%, #e2edf8 0%, #f1f5f9 65%, #f8fafc 100%)'
                      : 'radial-gradient(circle at 50% 45%, #111b2e 0%, #0d1019 68%, #090a0f 100%)',
                }}
              >
                <Suspense
                  fallback={
                    <img
                      src="/previews/norton-world-3d.jpg"
                      alt="3D Planet Portfolio Preview"
                      className="w-full h-full object-cover"
                    />
                  }
                >
                  <LazyHtmlLandingCanvas reducedMotion={reducedMotion} theme={theme} />
                </Suspense>

                <button
                  type="button"
                  onClick={onEnter3D}
                  className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-[2px] text-[11px] uppercase tracking-[0.08em] font-medium cursor-pointer hover:brightness-110 transition"
                  style={{
                    backgroundColor: 'var(--hp-accent)',
                    color: 'var(--hp-accent-ink)',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>LAUNCH_3D_MODE</span>
                </button>
              </div>

              <div
                className="px-4 py-3 border-t grid grid-cols-2 gap-3 text-xs"
                style={{ borderColor: 'var(--hp-border)' }}
              >
                <div>
                  <div className="font-medium">4 Drivable Vehicles</div>
                  <div style={{ color: 'var(--hp-muted)' }}>Rover, GT, Cyber, Van</div>
                </div>
                <div>
                  <div className="font-medium">Live Website Billboards</div>
                  <div style={{ color: 'var(--hp-muted)' }}>Interact inside the globe</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 02 // Flagship AI Automation Services */}
        <section id="html-ai" className="space-y-8 scroll-mt-24">
          <div className="space-y-5">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2.5">
                  <p
                    className="text-xs font-medium uppercase tracking-[0.08em]"
                    style={{ color: 'var(--hp-teal)', fontFamily: 'var(--font-mono)' }}
                  >
                    02 // AI_AUTOMATION_SERVICES
                  </p>
                  <span
                    className="px-2 py-0.5 rounded-[2px] text-[10px] uppercase tracking-[0.08em] font-medium bg-[#10B981]/15 text-[#059669] dark:text-[#10B981] border border-[#10B981]/30"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    CORE_OFFERING
                  </span>
                </div>
                <h2 className="text-[clamp(1.6rem,2.5vw,2.25rem)] font-semibold tracking-[-0.025em] leading-[1.15]">
                  Production AI workflows that qualify, book, and sync automatically
                </h2>
                <p className="text-sm sm:text-base leading-[1.6]" style={{ color: 'var(--hp-secondary)' }}>
                  Custom AI agents, n8n/Make orchestration, and KB-grounded voice &amp; chat receptionists built for
                  real business operations—with deterministic guardrails and clean CRM attribution.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <a
                  href={getWhatsAppUrl('Hi Nicolas, I want to set up AI automation workflows for my business.')}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-[2px] text-[#090A0F] text-[11px] uppercase tracking-[0.08em] font-medium hover:brightness-110 transition"
                  style={{ backgroundColor: 'var(--hp-teal)', fontFamily: 'var(--font-mono)' }}
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>BOOK_AI_AUDIT</span>
                </a>
                <button
                  type="button"
                  onClick={onEnter3D}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[2px] border text-[11px] uppercase tracking-[0.08em] font-medium cursor-pointer transition-colors"
                  style={{
                    backgroundColor: 'var(--hp-elevated)',
                    borderColor: 'var(--hp-border)',
                    color: 'var(--hp-accent)',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>VISIT_AI_HUB_3D</span>
                </button>
              </div>
            </div>

            <div className="editorial-rule h-px w-full" style={{ backgroundColor: 'var(--hp-border)' }} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {AI_AUTOMATION_PILLARS.map((pillar) => (
              <article
                key={pillar.id}
                className="rounded-[2px] border p-5 sm:p-6 flex flex-col justify-between gap-4 transition-colors"
                style={{
                  backgroundColor: 'var(--hp-elevated)',
                  borderColor: 'var(--hp-border)',
                  boxShadow: 'var(--hp-shadow)',
                }}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[11px] uppercase tracking-[0.08em] font-medium"
                      style={{ color: 'var(--hp-teal)', fontFamily: 'var(--font-mono)' }}
                    >
                      {pillar.code}
                    </span>
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--hp-teal)' }} aria-hidden="true" />
                  </div>

                  <h3 className="text-[1.15rem] font-medium tracking-[-0.015em] leading-[1.3]">
                    {pillar.title}
                  </h3>

                  <p className="text-sm leading-[1.6]" style={{ color: 'var(--hp-secondary)' }}>
                    {pillar.summary}
                  </p>
                </div>

                <div
                  className="pt-3 border-t text-[11px] uppercase tracking-[0.06em] truncate"
                  style={{
                    borderColor: 'var(--hp-border)',
                    color: 'var(--hp-muted)',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  {pillar.pipeline}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 03 // Selected Work & System Sandboxes */}
        <section id="html-work" className="space-y-8 scroll-mt-24">
          <div className="space-y-5">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <p
                  className="text-xs font-medium uppercase tracking-[0.08em]"
                  style={{ color: 'var(--hp-muted)', fontFamily: 'var(--font-mono)' }}
                >
                  03 // SELECTED_WORK
                </p>
                <h2 className="text-[clamp(1.6rem,2.5vw,2.25rem)] font-semibold tracking-[-0.025em] leading-[1.15]">
                  Selected work and system sandboxes
                </h2>
                <p className="text-sm sm:text-base leading-[1.6]" style={{ color: 'var(--hp-secondary)' }}>
                  Production client websites paired alongside working CRM, Ads reporting, and AI receptionist demos.
                </p>
              </div>

              {/* Clean Segmented Filter */}
              <div
                className="inline-flex flex-wrap gap-1 p-1 rounded-[2px] border self-start"
                style={{ backgroundColor: 'var(--hp-elevated)', borderColor: 'var(--hp-border)' }}
              >
                {(
                  [
                    { id: 'all', label: `ALL (${ALLOWED_PROJECTS.length})` },
                    { id: 'client', label: `CLIENT (${clientCount})` },
                    { id: 'demo', label: `DEMO (${demoCount})` },
                  ] as const
                ).map((tab) => {
                  const active = filter === tab.id
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setFilter(tab.id)}
                      className="px-3.5 py-1.5 rounded-[2px] text-[11px] uppercase tracking-[0.08em] font-medium cursor-pointer transition-colors"
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--hp-accent)',
                              color: 'var(--hp-accent-ink)',
                              fontFamily: 'var(--font-mono)',
                            }
                          : { color: 'var(--hp-muted)', fontFamily: 'var(--font-mono)' }
                      }
                    >
                      {tab.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="editorial-rule h-px w-full" style={{ backgroundColor: 'var(--hp-border)' }} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredProjects.map((proj, index) => {
              const isLeadCard = index === 0 && filteredProjects.length % 2 === 1
              return (
                <article key={proj.id} className={`work-card ${isLeadCard ? 'lg:col-span-2' : ''}`}>
                  {/* Preview Media Frame with Subtle Scroll Parallax */}
                  <div
                    className="work-media overflow-hidden relative group border-b"
                    style={{ backgroundColor: 'var(--hp-recess)', borderColor: 'var(--hp-border)' }}
                  >
                    <div
                      className="px-3.5 py-2 border-b flex items-center justify-between gap-2 text-[11px]"
                      style={{
                        backgroundColor: 'var(--hp-elevated)',
                        borderColor: 'var(--hp-border)',
                        color: 'var(--hp-muted)',
                        fontFamily: 'var(--font-mono)',
                      }}
                    >
                      <span className="truncate font-medium">{proj.domainLabel}</span>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-[2px] text-[10px] uppercase tracking-[0.08em] font-medium ${
                          proj.isDemo
                            ? 'bg-[#2563EB]/15 text-[#2563EB] dark:text-[#60A5FA] border border-[#2563EB]/30'
                            : 'bg-[#10B981]/15 text-[#059669] dark:text-[#10B981] border border-[#10B981]/30'
                        }`}
                      >
                        {proj.isDemo ? 'SYSTEM_DEMO' : 'CLIENT_BUILD'}
                      </span>
                    </div>

                    <div className="relative overflow-hidden aspect-[16/10]">
                      <img
                        src={proj.previewImage}
                        alt={`Screenshot preview of ${proj.name}`}
                        width={800}
                        height={500}
                        loading={index < 2 ? 'eager' : 'lazy'}
                        decoding="async"
                        className="work-media-parallax w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                      {proj.iframeAllowed && !failedIframes[proj.id] && (
                        <iframe
                          src={proj.href}
                          title={`Live preview of ${proj.name}`}
                          loading="lazy"
                          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                          tabIndex={-1}
                          aria-hidden="true"
                          onError={() => setFailedIframes((prev) => ({ ...prev, [proj.id]: true }))}
                          className="pointer-events-none absolute inset-0 w-[200%] h-[200%] origin-top-left scale-50 border-0"
                        />
                      )}
                    </div>
                  </div>

                  {/* Card Header & Body */}
                  <div className="work-card-body p-5 sm:p-6 flex flex-col justify-between gap-3">
                    <header className="space-y-1.5">
                      <p
                        className="text-[11px] uppercase tracking-[0.08em] font-medium"
                        style={{ color: 'var(--hp-teal)', fontFamily: 'var(--font-mono)' }}
                      >
                        {proj.category}
                      </p>
                      <h3 className="text-[1.15rem] font-medium tracking-[-0.015em] leading-[1.3]">
                        <a
                          href={proj.href}
                          target="_blank"
                          rel="noreferrer"
                          className="work-card-link hover:opacity-80 transition-opacity"
                        >
                          {proj.name}
                        </a>
                      </h3>
                    </header>

                    <p className="text-sm leading-[1.6]" style={{ color: 'var(--hp-secondary)' }}>
                      {proj.description}
                    </p>
                  </div>

                  {/* Card Footer */}
                  <footer
                    className="px-5 sm:px-6 pb-5 pt-3 flex items-center justify-between gap-3 border-t text-[11px] uppercase tracking-[0.08em]"
                    style={{ borderColor: 'var(--hp-border)', fontFamily: 'var(--font-mono)' }}
                  >
                    <span className="inline-flex items-center gap-1 font-medium" style={{ color: 'var(--hp-accent)' }}>
                      <span>{proj.isDemo ? 'OPEN_DEMO' : 'VISIT_SITE'}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>

                    <button
                      type="button"
                      onClick={() => setActivePreview(proj)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] border font-medium cursor-pointer transition-colors"
                      style={{
                        backgroundColor: 'var(--hp-pill-bg)',
                        borderColor: 'var(--hp-border)',
                        color: 'var(--hp-ink)',
                      }}
                    >
                      <Expand className="w-3 h-3" aria-hidden="true" />
                      <span>
                        INSPECT <span className="visually-hidden">{proj.name}</span>
                      </span>
                    </button>
                  </footer>
                </article>
              )
            })}
          </div>
        </section>

        {/* 03 // System Architecture Index */}
        <section id="html-services" className="space-y-6 scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-2">
              <p
                className="text-xs font-medium uppercase tracking-[0.08em]"
                style={{ color: 'var(--hp-muted)', fontFamily: 'var(--font-mono)' }}
              >
                04 // SYSTEM_ARCHITECTURE
              </p>
              <h2 className="text-[clamp(1.6rem,2.5vw,2.25rem)] font-semibold tracking-[-0.025em] leading-[1.15]">
                How every system connects
              </h2>
              <p className="text-sm sm:text-base max-w-xl leading-[1.6]" style={{ color: 'var(--hp-secondary)' }}>
                Five focused capabilities modeled directly as explorable districts on the 3D planet.
              </p>
            </div>
            <button
              type="button"
              onClick={onEnter3D}
              className="self-start inline-flex items-center gap-1.5 px-4 py-2 rounded-[2px] border text-[11px] uppercase tracking-[0.08em] font-medium cursor-pointer transition-colors"
              style={{
                backgroundColor: 'var(--hp-elevated)',
                borderColor: 'var(--hp-border)',
                color: 'var(--hp-accent)',
                fontFamily: 'var(--font-mono)',
              }}
            >
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span>DRIVE_DISTRICTS</span>
            </button>
          </div>

          <div className="editorial-rule h-px w-full" style={{ backgroundColor: 'var(--hp-border)' }} />

          <div className="divide-y" style={{ borderColor: 'var(--hp-border)' }}>
            {serviceZones.map((zone, idx) => (
              <article
                key={zone.id}
                className="py-5 sm:py-6 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-baseline"
                style={{ borderColor: 'var(--hp-border)' }}
              >
                <div className="md:col-span-4 flex items-center gap-2.5">
                  <span
                    className="text-[11px] tabular-nums"
                    style={{ color: 'var(--hp-muted)', fontFamily: 'var(--font-mono)' }}
                  >
                    0{idx + 1}
                  </span>
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: zone.color }} aria-hidden="true" />
                  <h3 className="text-[1.15rem] font-medium tracking-[-0.015em]">{zone.name}</h3>
                </div>
                <div
                  className="md:col-span-3 text-xs uppercase tracking-[0.06em] font-medium"
                  style={{ color: 'var(--hp-teal)', fontFamily: 'var(--font-mono)' }}
                >
                  {zone.subtitle}
                </div>
                <p className="md:col-span-5 text-sm leading-[1.6]" style={{ color: 'var(--hp-secondary)' }}>
                  {zone.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* 04 // Direct Dispatch & Instant WhatsApp */}
        <section id="html-contact" className="space-y-8 scroll-mt-24">
          <div className="editorial-rule h-px w-full" style={{ backgroundColor: 'var(--hp-border)' }} />

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
            <div className="lg:col-span-2 space-y-5">
              <p
                className="text-xs font-medium uppercase tracking-[0.08em]"
                style={{ color: 'var(--hp-muted)', fontFamily: 'var(--font-mono)' }}
              >
                05 // DIRECT_DISPATCH
              </p>
              <h2
                id={contactHeadingId}
                className="text-[clamp(1.6rem,2.5vw,2.25rem)] font-semibold tracking-[-0.025em] leading-[1.15]"
              >
                Start a project
              </h2>
              <p className="text-sm sm:text-base leading-[1.6]" style={{ color: 'var(--hp-secondary)' }}>
                $50/hour flat rate for visual design, full-stack engineering, CRM automation, and AI implementation.{' '}
                {mockMode ? '(Demo Mock Mode active.)' : ''}
              </p>

              <div
                className="rounded-[2px] border p-5 space-y-3"
                style={{
                  backgroundColor: 'var(--hp-elevated)',
                  borderColor: 'var(--hp-border)',
                  boxShadow: 'var(--hp-shadow)',
                }}
              >
                <div className="text-sm font-medium">Need a quick scope check?</div>
                <p className="text-xs leading-[1.6]" style={{ color: 'var(--hp-secondary)' }}>
                  Clear hourly estimates, live staging URLs before final handoff, and direct access on WhatsApp.
                </p>
                <a
                  href={getWhatsAppUrl('Hi Nicolas, I want to start a project with you.')}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[2px] text-[#090A0F] font-medium text-[12px] uppercase tracking-[0.08em] transition-colors hover:brightness-110"
                  style={{ backgroundColor: 'var(--hp-teal)', fontFamily: 'var(--font-mono)' }}
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>WHATSAPP (+593 97 869 2413)</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-3">
              {submittedId ? (
                <div
                  className="rounded-[2px] border p-6 space-y-3"
                  style={{
                    backgroundColor: 'var(--hp-elevated)',
                    borderColor: 'var(--hp-teal)',
                  }}
                  role="status"
                >
                  <h3 className="text-lg font-semibold" style={{ color: 'var(--hp-teal)' }}>
                    Inquiry received
                  </h3>
                  <p className="text-sm" style={{ fontFamily: 'var(--font-mono)' }}>
                    REFERENCE_ID: {submittedId}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmittedId(null)}
                    className="px-4 py-2 rounded-[2px] text-[12px] uppercase tracking-[0.08em] font-medium cursor-pointer"
                    style={{
                      backgroundColor: 'var(--hp-accent)',
                      color: 'var(--hp-accent-ink)',
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    SEND_ANOTHER
                  </button>
                </div>
              ) : (
                <form
                  method="POST"
                  onSubmit={handleSubmit}
                  aria-labelledby={contactHeadingId}
                  className="rounded-[2px] border p-6 space-y-5"
                  style={{
                    backgroundColor: 'var(--hp-elevated)',
                    borderColor: 'var(--hp-border)',
                    boxShadow: 'var(--hp-shadow)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[11px] uppercase tracking-[0.08em]"
                      style={{ color: 'var(--hp-muted)', fontFamily: 'var(--font-mono)' }}
                    >
                      REQUIRED_FIELDS *
                    </span>
                    <button
                      type="button"
                      onClick={fillExample}
                      className="px-3.5 py-1.5 rounded-[2px] border text-[11px] uppercase tracking-[0.08em] cursor-pointer transition-colors"
                      style={{
                        backgroundColor: 'var(--hp-pill-bg)',
                        borderColor: 'var(--hp-border)',
                        color: 'var(--hp-ink)',
                        fontFamily: 'var(--font-mono)',
                      }}
                    >
                      FILL_EXAMPLE
                    </button>
                  </div>

                  <div className="hidden" aria-hidden="true">
                    <input
                      type="text"
                      name="website"
                      tabIndex={-1}
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                    <div>
                      <label htmlFor="html-name" className="block text-xs font-medium mb-1">
                        Full name <span aria-hidden="true">*</span>
                      </label>
                      <span className="block text-[11px] mb-1.5" style={{ color: 'var(--hp-muted)' }}>
                        First and last name
                      </span>
                      <input
                        id="html-name"
                        name="name"
                        autoComplete="name"
                        enterKeyHint="next"
                        aria-invalid={invalidFields.name ? 'true' : 'false'}
                        required
                        value={name}
                        onChange={(e) => handleFieldChange('name', e.currentTarget, setName)}
                        onBlur={(e) => handleFieldBlur('name', 'Full name', e.currentTarget)}
                        className="form-field-input w-full rounded-[2px] px-3.5 py-2.5 border"
                        style={{
                          backgroundColor: 'var(--hp-input-bg)',
                          borderColor: 'var(--hp-border-strong)',
                          color: 'var(--hp-ink)',
                        }}
                      />
                      <div className="error-msg">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Enter your name.</span>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="html-email" className="block text-xs font-medium mb-1">
                        Email address <span aria-hidden="true">*</span>
                      </label>
                      <span id={emailHintId} className="block text-[11px] mb-1.5" style={{ color: 'var(--hp-muted)' }}>
                        Format: you@company.com
                      </span>
                      <input
                        id="html-email"
                        name="email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        enterKeyHint="next"
                        aria-describedby={emailHintId}
                        aria-invalid={invalidFields.email ? 'true' : 'false'}
                        required
                        value={email}
                        onChange={(e) => handleFieldChange('email', e.currentTarget, setEmail)}
                        onBlur={(e) => handleFieldBlur('email', 'Email address', e.currentTarget)}
                        className="form-field-input w-full rounded-[2px] px-3.5 py-2.5 border"
                        style={{
                          backgroundColor: 'var(--hp-input-bg)',
                          borderColor: 'var(--hp-border-strong)',
                          color: 'var(--hp-ink)',
                        }}
                      />
                      <div className="error-msg">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Enter an email like you@company.com.</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                    <div>
                      <label htmlFor="html-company" className="block text-xs font-medium mb-1">
                        Company or organization <span aria-hidden="true">*</span>
                      </label>
                      <span className="block text-[11px] mb-1.5" style={{ color: 'var(--hp-muted)' }}>
                        Business or practice name
                      </span>
                      <input
                        id="html-company"
                        name="company"
                        autoComplete="organization"
                        enterKeyHint="next"
                        aria-invalid={invalidFields.company ? 'true' : 'false'}
                        required
                        value={company}
                        onChange={(e) => handleFieldChange('company', e.currentTarget, setCompany)}
                        onBlur={(e) => handleFieldBlur('company', 'Company', e.currentTarget)}
                        className="form-field-input w-full rounded-[2px] px-3.5 py-2.5 border"
                        style={{
                          backgroundColor: 'var(--hp-input-bg)',
                          borderColor: 'var(--hp-border-strong)',
                          color: 'var(--hp-ink)',
                        }}
                      />
                      <div className="error-msg">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Enter your company name.</span>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="html-need" className="block text-xs font-medium mb-1">
                        Primary project focus <span aria-hidden="true">*</span>
                      </label>
                      <span className="block text-[11px] mb-1.5" style={{ color: 'var(--hp-muted)' }}>
                        Website, CRM, Ads, or AI scope
                      </span>
                      <input
                        id="html-need"
                        name="need"
                        enterKeyHint="done"
                        aria-invalid={invalidFields.need ? 'true' : 'false'}
                        required
                        value={need}
                        onChange={(e) => handleFieldChange('need', e.currentTarget, setNeed)}
                        onBlur={(e) => handleFieldBlur('need', 'Primary project focus', e.currentTarget)}
                        className="form-field-input w-full rounded-[2px] px-3.5 py-2.5 border"
                        style={{
                          backgroundColor: 'var(--hp-input-bg)',
                          borderColor: 'var(--hp-border-strong)',
                          color: 'var(--hp-ink)',
                        }}
                      />
                      <div className="error-msg">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Describe what you want to build.</span>
                      </div>
                    </div>
                  </div>

                  {errorMsg && (
                    <p role="alert" className="text-xs flex items-center gap-1.5" style={{ color: 'var(--hp-error)' }}>
                      <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{errorMsg}</span>
                    </p>
                  )}

                  <button
                    type="submit"
                    aria-disabled={submitting}
                    className="px-6 py-3 rounded-[2px] font-medium text-[12px] uppercase tracking-[0.08em] cursor-pointer hover:brightness-110 disabled:opacity-60 transition"
                    style={{
                      backgroundColor: 'var(--hp-accent)',
                      color: 'var(--hp-accent-ink)',
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    {submitting ? 'SENDING_INQUIRY...' : 'SEND_PROJECT_INQUIRY'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t py-8 px-5 text-xs" style={{ borderColor: 'var(--hp-border)', color: 'var(--hp-muted)' }}>
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <NortonLogo size="sm" />
          <button
            type="button"
            onClick={onEnter3D}
            className="font-medium uppercase tracking-[0.08em] hover:underline cursor-pointer"
            style={{ color: 'var(--hp-accent)', fontFamily: 'var(--font-mono)' }}
          >
            LAUNCH_3D_PLANET →
          </button>
        </div>
      </footer>

      {/* Native Light-Dismiss <dialog> Quick Inspector for Project Previews */}
      <dialog
        ref={previewDialogRef}
        onClose={() => setActivePreview(null)}
        aria-labelledby="preview-dialog-title"
        {...({ closedby: 'any' } as Record<string, string>)}
        className="preview-dialog m-auto w-[92vw] max-w-3xl rounded-[2px] border p-0 overflow-hidden"
        style={{
          backgroundColor: 'var(--hp-elevated)',
          borderColor: 'var(--hp-border-strong)',
          color: 'var(--hp-ink)',
          boxShadow: 'var(--hp-shadow)',
        }}
      >
        {activePreview && (
          <div>
            <div
              className="px-5 py-3.5 border-b flex items-center justify-between gap-3"
              style={{ borderColor: 'var(--hp-border)', backgroundColor: 'var(--hp-recess)' }}
            >
              <div className="flex items-center gap-2.5 min-w-0" style={{ fontFamily: 'var(--font-mono)' }}>
                <span
                  className={`px-2.5 py-0.5 rounded-[2px] text-[10px] uppercase tracking-[0.08em] font-medium ${
                    activePreview.isDemo
                      ? 'bg-[#2563EB]/15 text-[#2563EB] dark:text-[#60A5FA] border border-[#2563EB]/30'
                      : 'bg-[#10B981]/15 text-[#059669] dark:text-[#10B981] border border-[#10B981]/30'
                  }`}
                >
                  {activePreview.isDemo ? 'SYSTEM_DEMO' : 'CLIENT_BUILD'}
                </span>
                <span className="text-xs truncate" style={{ color: 'var(--hp-muted)' }}>
                  {activePreview.domainLabel}
                </span>
              </div>
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setActivePreview(null)}
                className="p-1.5 rounded-[2px] border cursor-pointer transition-colors"
                style={{
                  backgroundColor: 'var(--hp-pill-bg)',
                  borderColor: 'var(--hp-border)',
                  color: 'var(--hp-ink)',
                }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div style={{ backgroundColor: 'var(--hp-recess)' }}>
              {activePreview.iframeAllowed && !failedIframes[activePreview.id] ? (
                <iframe
                  src={activePreview.href}
                  title={`Interactive preview of ${activePreview.name}`}
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                  onError={() => setFailedIframes((prev) => ({ ...prev, [activePreview.id]: true }))}
                  className="w-full h-[56vh] border-0 bg-white"
                />
              ) : (
                <img
                  src={activePreview.previewImage}
                  alt={`Large preview of ${activePreview.name}`}
                  width={800}
                  height={500}
                  className="w-full max-h-[56vh] object-cover object-top"
                />
              )}
            </div>

            <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p
                  className="text-[11px] uppercase tracking-[0.08em] font-medium"
                  style={{ color: 'var(--hp-teal)', fontFamily: 'var(--font-mono)' }}
                >
                  {activePreview.category}
                </p>
                <h1 id="preview-dialog-title" className="text-xl font-semibold">
                  {activePreview.name}
                </h1>
                <p className="text-sm max-w-xl" style={{ color: 'var(--hp-secondary)' }}>
                  {activePreview.description}
                </p>
              </div>
              <a
                href={activePreview.href}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-[2px] text-[12px] uppercase tracking-[0.08em] font-medium hover:brightness-110 transition"
                style={{
                  backgroundColor: 'var(--hp-accent)',
                  color: 'var(--hp-accent-ink)',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                <span>{activePreview.isDemo ? 'OPEN_DEMO' : 'VISIT_SITE'}</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}
      </dialog>
    </div>
  )
}
