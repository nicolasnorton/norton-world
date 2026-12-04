import { AlertCircle, ArrowUpRight, Compass, Expand, Gamepad2, Globe, MessageCircle, Sparkles, X } from 'lucide-react'
import { Suspense, lazy, useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { ALLOWED_PROJECTS, ZONES, type ProjectItem } from '../data/worldData'
import { getWhatsAppUrl } from '../lib/whatsappLink'
import { isMockModeEnabled, submitWorldContact } from '../lib/worldContactApi'

const LazyHtmlLandingCanvas = lazy(() =>
  import('./HtmlLandingCanvas').then((mod) => ({ default: mod.HtmlLandingCanvas }))
)

interface HtmlFallbackProps {
  onEnter3D: () => void
  reducedMotion: boolean
}

type FilterKind = 'all' | 'client' | 'demo'

export function HtmlFallback({ onEnter3D, reducedMotion }: HtmlFallbackProps) {
  const mockMode = isMockModeEnabled()
  const [filter, setFilter] = useState<FilterKind>('all')
  const [activePreview, setActivePreview] = useState<ProjectItem | null>(null)
  const previewDialogRef = useRef<HTMLDialogElement>(null)
  const progressRef = useRef<HTMLDivElement>(null)
  const contactHeadingId = useId()
  const emailHintId = useId()

  // Contact form state
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [company, setCompany] = useState('')
  const [need, setNeed] = useState('Lead gen & CRM setup')
  const [honeypot, setHoneypot] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submittedId, setSubmittedId] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [liveAnnouncement, setLiveAnnouncement] = useState('')
  const [invalidFields, setInvalidFields] = useState<Record<string, boolean>>({})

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
    <div className="relative min-h-screen bg-[#070b10] text-[#f6f4ef] overflow-x-hidden">
      {/* Scroll progress bar driven by CSS scroll() timeline */}
      <div id="html-scroll-progress" ref={progressRef} aria-hidden="true" />

      {/* Screen-reader polite validation & status announcer */}
      <div className="visually-hidden" aria-live="polite">
        {liveAnnouncement}
      </div>

      <a
        href="#hero-heading"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#e7a95b] focus:text-[#070b10] focus:font-semibold focus:rounded-lg"
      >
        Skip to content
      </a>

      {/* Interactive 3D Archipelago Miniature Diorama Background */}
      <Suspense fallback={null}>
        <LazyHtmlLandingCanvas reducedMotion={reducedMotion} />
      </Suspense>

      {/* Sticky Glass Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#070b10]/75 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <a href="#top" className="flex items-center gap-2.5 text-[#f6f4ef] hover:opacity-90">
            <span className="w-2.5 h-2.5 rounded-full bg-[#e7a95b] shadow-[0_0_12px_#e7a95b]" aria-hidden="true" />
            <span className="font-bold text-base sm:text-lg tracking-tight">Nicolás Norton</span>
          </a>

          <nav className="flex flex-wrap items-center gap-4 sm:gap-5 text-xs sm:text-sm text-[#9eb0c2]" aria-label="Primary navigation">
            <a href="#html-work" className="hover:text-white transition-colors">
              Work &amp; previews
            </a>
            <a href="#html-services" className="hover:text-white transition-colors">
              Systems
            </a>
            <a href="#html-contact" className="hover:text-white transition-colors">
              Contact
            </a>
            <button
              type="button"
              onClick={onEnter3D}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#e7a95b] text-[#070b10] font-semibold text-xs cursor-pointer hover:brightness-105 shadow-lg shadow-[#e7a95b]/20"
            >
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{reducedMotion ? '3D World (Reduced)' : 'Play 3D World'}</span>
            </button>
          </nav>
        </div>
      </header>

      <main id="top" className="relative z-10 max-w-6xl mx-auto px-5 pb-24 space-y-24">
        {/* Asymmetric Hero Pairing Strong Typography With Live 3D Archipelago Preview */}
        <section className="min-h-[82vh] py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs world-glass border-[#e7a95b]/35 text-[#fde68a]">
              <Sparkles className="w-3.5 h-3.5 text-[#e7a95b]" aria-hidden="true" />
              <span>Ecuador-based builder for US small businesses, $50/hour flat rate</span>
            </div>

            <h1
              id="hero-heading"
              tabIndex={-1}
              className="text-4xl sm:text-5xl lg:text-[3.55rem] font-bold tracking-[-0.03em] leading-[1.03] text-[#f6f4ef]"
            >
              High-speed websites, CRM pipelines, and grounded AI systems.
            </h1>

            <p className="text-[#9eb0c2] max-w-[58ch] text-base sm:text-lg leading-relaxed">
              Every engagement combines fast React frontends, automated GoHighLevel or HubSpot follow-up, and
              knowledge-base AI receptionists built without retainers or invented promises.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onEnter3D}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#e7a95b] text-[#070b10] font-semibold text-sm cursor-pointer hover:brightness-105 shadow-xl shadow-[#e7a95b]/25 transition-all"
              >
                <Gamepad2 className="w-4 h-4" aria-hidden="true" />
                <span>Drive the 3D Planet</span>
              </button>
              <a
                href={getWhatsAppUrl('Hi Nicolás, I saw your portfolio and would like to chat about a project.')}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#051a12] font-semibold text-sm shadow-lg shadow-emerald-500/20 transition-colors"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>WhatsApp Instant Chat</span>
              </a>
              <a
                href="#html-work"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full world-glass hover:border-[#e7a95b]/55 text-sm font-medium text-white transition-colors"
              >
                <span>Browse preview gallery</span>
              </a>
            </div>
          </div>

          {/* Interactive 3D Archipelago Feature Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl world-glass overflow-hidden border border-white/15 shadow-2xl">
              <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between gap-2 bg-black/40">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <Globe className="w-3.5 h-3.5 text-[#e7a95b]" aria-hidden="true" />
                  <span>Playable Three.js Edition</span>
                </div>
                <span className="text-[11px] text-[#e7a95b] font-medium">4 Islands &amp; Bridges</span>
              </div>

              <div className="relative group">
                <img
                  src="/previews/norton-world-3d.jpg"
                  alt="Preview of the playable 3D archipelago with the Safari Rover parked on the central mainland"
                  width={800}
                  height={500}
                  fetchPriority="high"
                  loading="eager"
                  className="w-full aspect-[16/10] object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#070b10]/90 via-transparent to-transparent" />
                <button
                  type="button"
                  onClick={onEnter3D}
                  className="absolute bottom-3.5 right-3.5 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#e7a95b] text-[#070b10] text-xs font-semibold cursor-pointer hover:brightness-105 shadow-lg"
                >
                  <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Enter 3D Rover</span>
                </button>
              </div>

              <div className="p-4 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-black/35 border border-white/10 px-3 py-2">
                  <div className="text-white font-medium">Central Mainland</div>
                  <div className="text-[#9eb0c2]">CRM &amp; Speed-to-Lead</div>
                </div>
                <div className="rounded-xl bg-black/35 border border-white/10 px-3 py-2">
                  <div className="text-white font-medium">3 Outer Islands</div>
                  <div className="text-[#9eb0c2]">Atelier, Ads, AI Lab</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Visual Work Gallery with Live Site Previews */}
        <section id="html-work" className="space-y-8 scroll-mt-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
            <div className="space-y-2 max-w-2xl">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#f6f4ef]">
                Selected work and interactive demos
              </h2>
              <p className="text-sm sm:text-base text-[#9eb0c2] leading-relaxed">
                Production client sites alongside functional sandbox builds. Select any card to visit live or inspect a
                larger preview.
              </p>
            </div>

            {/* Filter Buttons */}
            <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-full bg-white/[0.04] border border-white/10 self-start">
              {(
                [
                  { id: 'all', label: `All builds (${ALLOWED_PROJECTS.length})` },
                  { id: 'client', label: `Client work (${clientCount})` },
                  { id: 'demo', label: `System demos (${demoCount})` },
                ] as const
              ).map((tab) => {
                const active = filter === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilter(tab.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                      active ? 'bg-[#e7a95b] text-[#070b10]' : 'text-[#9eb0c2] hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredProjects.map((proj, index) => {
              const isLeadCard = index === 0 && filteredProjects.length % 2 === 1
              return (
                <article
                  key={proj.id}
                  className={`work-card ${isLeadCard ? 'lg:col-span-2' : ''}`}
                >
                  {/* Visual Preview Frame */}
                  <div className="work-media bg-[#0a1017] border-b border-white/10 overflow-hidden relative group">
                    <div className="px-3.5 py-2 bg-[#070b10]/90 border-b border-white/10 flex items-center justify-between gap-2 text-[11px] text-[#9eb0c2]">
                      <div className="flex items-center gap-1.5 truncate">
                        <span className="w-2 h-2 rounded-full bg-white/20 shrink-0" aria-hidden="true" />
                        <span className="truncate">{proj.domainLabel}</span>
                      </div>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-medium ${
                          proj.isDemo
                            ? 'bg-amber-500/15 text-amber-300 border border-amber-400/30'
                            : 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                        }`}
                      >
                        {proj.isDemo ? 'Fictional Demo' : 'Real Project'}
                      </span>
                    </div>

                    <div className="relative overflow-hidden">
                      <img
                        src={proj.previewImage}
                        alt={`Screenshot preview of ${proj.name}`}
                        width={800}
                        height={500}
                        loading={index < 2 ? 'eager' : 'lazy'}
                        decoding="async"
                        className="w-full aspect-[16/10] object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                  </div>

                  {/* Card Header & Content */}
                  <div className="work-card-body p-5 sm:p-6 flex flex-col justify-between gap-3">
                    <header className="space-y-1.5">
                      <p className="text-xs font-medium text-[#e7a95b]">{proj.category}</p>
                      <h3 className="text-xl font-semibold tracking-tight text-[#f6f4ef]">
                        <a
                          href={proj.href}
                          target="_blank"
                          rel="noreferrer"
                          className="work-card-link hover:text-[#e7a95b] transition-colors"
                        >
                          {proj.name}
                        </a>
                      </h3>
                    </header>

                    <p className="text-sm text-[#9eb0c2] leading-relaxed">{proj.description}</p>
                  </div>

                  {/* Card Footer Actions */}
                  <footer className="px-5 sm:px-6 pb-5 pt-2 flex items-center justify-between gap-3 border-t border-white/5 text-xs">
                    <span className="inline-flex items-center gap-1 font-medium text-[#e7a95b]">
                      <span>{proj.isDemo ? 'Open live demo' : 'Visit live site'}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>

                    <button
                      type="button"
                      onClick={() => setActivePreview(proj)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 font-medium cursor-pointer transition-colors"
                    >
                      <Expand className="w-3 h-3" aria-hidden="true" />
                      <span>
                        Inspect <span className="visually-hidden">{proj.name}</span>
                      </span>
                    </button>
                  </footer>
                </article>
              )
            })}
          </div>
        </section>

        {/* System Architecture & Connected 3D Island Districts */}
        <section id="html-services" className="space-y-8 scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/10 pb-6">
            <div className="space-y-2">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#f6f4ef]">
                How each capability connects
              </h2>
              <p className="text-sm sm:text-base text-[#9eb0c2] max-w-xl">
                These five operational layers form the districts inside the playable 3D archipelago.
              </p>
            </div>
            <button
              type="button"
              onClick={onEnter3D}
              className="self-start inline-flex items-center gap-1.5 px-4 py-2 rounded-full world-glass hover:border-[#e7a95b]/55 text-xs font-medium text-[#e7a95b] cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Explore districts in 3D</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
            {serviceZones.map((zone, idx) => (
              <article
                key={zone.id}
                className={`rounded-2xl world-glass p-5 flex flex-col justify-between gap-4 border-l-2 ${
                  idx < 2 ? 'md:col-span-3' : 'md:col-span-2'
                }`}
                style={{ borderLeftColor: zone.color }}
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-medium" style={{ color: zone.color }}>
                    <span className="w-2 h-2 rounded-full" style={{ background: zone.color }} aria-hidden="true" />
                    <span>{zone.subtitle}</span>
                  </div>
                  <h3 className="text-lg font-semibold text-[#f6f4ef]">{zone.name}</h3>
                  <p className="text-sm text-[#9eb0c2] leading-relaxed">{zone.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Direct Inquiry Section */}
        <section id="html-contact" className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start scroll-mt-24">
          <div className="lg:col-span-2 space-y-4">
            <h2 id={contactHeadingId} className="text-3xl sm:text-4xl font-bold tracking-tight text-[#f6f4ef]">
              Start a project
            </h2>
            <p className="text-sm sm:text-base text-[#9eb0c2] leading-relaxed">
              $50/hour flat rate for design, full-stack engineering, CRM wiring, and AI implementation. Submissions go
              through the same GoHighLevel-backed endpoint as the 3D Contact Dock.{' '}
              {mockMode ? '(Demo Mock Mode active.)' : ''}
            </p>
            <div className="rounded-2xl world-glass p-4 text-xs text-[#9eb0c2] space-y-2.5">
              <div className="font-medium text-white">Direct collaboration terms</div>
              <p>Clear hourly scope, real staging previews before handoff, and zero invented guarantees.</p>
              <a
                href={getWhatsAppUrl('Hi Nicolás, I want to start a project with you.')}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#051a12] font-semibold text-xs transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-3">
            {submittedId ? (
              <div className="rounded-2xl world-glass border-[#e7a95b]/50 p-6 space-y-3" role="status">
                <h3 className="text-lg font-semibold text-[#e7a95b]">Inquiry received</h3>
                <p className="text-sm text-slate-200 font-mono">Reference ID: {submittedId}</p>
                <button
                  type="button"
                  onClick={() => setSubmittedId(null)}
                  className="px-4 py-2 rounded-full bg-white text-[#070b10] text-xs font-semibold cursor-pointer"
                >
                  Send another inquiry
                </button>
              </div>
            ) : (
              <form
                method="POST"
                onSubmit={handleSubmit}
                aria-labelledby={contactHeadingId}
                className="rounded-2xl world-glass p-6 space-y-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-[#9eb0c2]">All fields are required.</span>
                  <button
                    type="button"
                    onClick={fillExample}
                    className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-xs text-slate-200 cursor-pointer"
                  >
                    Fill example data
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
                    <label htmlFor="html-name" className="block text-xs font-medium text-slate-200 mb-1">
                      Full name <span aria-hidden="true">*</span>
                    </label>
                    <span className="block text-[11px] text-[#9eb0c2] mb-1.5">First and last name</span>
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
                      className="form-field-input w-full rounded-xl px-3.5 py-2.5 bg-black/50 border border-white/15 text-white focus-visible:outline-2 focus-visible:outline-[#e7a95b] focus-visible:outline-offset-2"
                    />
                    <div className="error-msg">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Enter your name.</span>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="html-email" className="block text-xs font-medium text-slate-200 mb-1">
                      Email address <span aria-hidden="true">*</span>
                    </label>
                    <span id={emailHintId} className="block text-[11px] text-[#9eb0c2] mb-1.5">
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
                      className="form-field-input w-full rounded-xl px-3.5 py-2.5 bg-black/50 border border-white/15 text-white focus-visible:outline-2 focus-visible:outline-[#e7a95b] focus-visible:outline-offset-2"
                    />
                    <div className="error-msg">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Enter an email like you@company.com.</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                  <div>
                    <label htmlFor="html-company" className="block text-xs font-medium text-slate-200 mb-1">
                      Company or organization <span aria-hidden="true">*</span>
                    </label>
                    <span className="block text-[11px] text-[#9eb0c2] mb-1.5">Business or practice name</span>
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
                      className="form-field-input w-full rounded-xl px-3.5 py-2.5 bg-black/50 border border-white/15 text-white focus-visible:outline-2 focus-visible:outline-[#e7a95b] focus-visible:outline-offset-2"
                    />
                    <div className="error-msg">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Enter your company name.</span>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="html-need" className="block text-xs font-medium text-slate-200 mb-1">
                      Primary project focus <span aria-hidden="true">*</span>
                    </label>
                    <span className="block text-[11px] text-[#9eb0c2] mb-1.5">Website, CRM, Ads, or AI scope</span>
                    <input
                      id="html-need"
                      name="need"
                      enterKeyHint="done"
                      aria-invalid={invalidFields.need ? 'true' : 'false'}
                      required
                      value={need}
                      onChange={(e) => handleFieldChange('need', e.currentTarget, setNeed)}
                      onBlur={(e) => handleFieldBlur('need', 'Primary project focus', e.currentTarget)}
                      className="form-field-input w-full rounded-xl px-3.5 py-2.5 bg-black/50 border border-white/15 text-white focus-visible:outline-2 focus-visible:outline-[#e7a95b] focus-visible:outline-offset-2"
                    />
                    <div className="error-msg">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Describe what you want to build.</span>
                    </div>
                  </div>
                </div>

                {errorMsg && (
                  <p role="alert" className="text-xs text-amber-300 flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{errorMsg}</span>
                  </p>
                )}

                <button
                  type="submit"
                  aria-disabled={submitting}
                  className="px-6 py-3 rounded-full bg-[#e7a95b] text-[#070b10] font-semibold text-sm cursor-pointer hover:brightness-105 disabled:opacity-60"
                >
                  {submitting ? 'Sending inquiry...' : 'Send inquiry'}
                </button>
              </form>
            )}
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/10 py-8 px-5 text-xs text-[#9eb0c2]">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <span>Nicolás Norton, Full-stack growth systems &amp; WebGL portfolio</span>
          <button
            type="button"
            onClick={onEnter3D}
            className="text-[#e7a95b] hover:underline cursor-pointer"
          >
            Launch playable 3D world
          </button>
        </div>
      </footer>

      {/* Native Light-Dismiss <dialog> Quick Inspector for Project Previews */}
      <dialog
        ref={previewDialogRef}
        onClose={() => setActivePreview(null)}
        aria-labelledby="preview-dialog-title"
        {...({ closedby: 'any' } as Record<string, string>)}
        className="preview-dialog m-auto w-[92vw] max-w-3xl rounded-3xl world-glass text-[#f6f4ef] p-0 overflow-hidden shadow-2xl border border-white/20"
      >
        {activePreview && (
          <div>
            <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-3 bg-black/50">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                    activePreview.isDemo
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                  }`}
                >
                  {activePreview.isDemo ? 'Fictional Demo' : 'Real Project'}
                </span>
                <span className="text-xs text-[#9eb0c2] truncate">{activePreview.domainLabel}</span>
              </div>
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setActivePreview(null)}
                className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-black/60">
              <img
                src={activePreview.previewImage}
                alt={`Large preview of ${activePreview.name}`}
                width={800}
                height={500}
                className="w-full max-h-[56vh] object-cover object-top"
              />
            </div>

            <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs text-[#e7a95b]">{activePreview.category}</p>
                <h1 id="preview-dialog-title" className="text-xl font-bold text-[#f6f4ef]">
                  {activePreview.name}
                </h1>
                <p className="text-sm text-[#9eb0c2] max-w-xl">{activePreview.description}</p>
              </div>
              <a
                href={activePreview.href}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#e7a95b] text-[#070b10] text-xs font-semibold hover:brightness-105"
              >
                <span>{activePreview.isDemo ? 'Open live demo' : 'Visit live site'}</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}
      </dialog>
    </div>
  )
}
