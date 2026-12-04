import { ArrowUpRight, Compass, Cpu, Layers, Sparkles, Terminal } from 'lucide-react'
import { Suspense, lazy, useState, type FormEvent } from 'react'
import { ALLOWED_PROJECTS, ZONES } from '../data/worldData'
import { isMockModeEnabled, submitWorldContact } from '../lib/worldContactApi'

const LazyHtmlLandingCanvas = lazy(() =>
  import('./HtmlLandingCanvas').then((mod) => ({ default: mod.HtmlLandingCanvas }))
)

interface HtmlFallbackProps {
  onEnter3D: () => void
  reducedMotion: boolean
}

export function HtmlFallback({ onEnter3D, reducedMotion }: HtmlFallbackProps) {
  const mockMode = isMockModeEnabled()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [company, setCompany] = useState('')
  const [need, setNeed] = useState('Lead gen & CRM setup')
  const [honeypot, setHoneypot] = useState('')
  const [submittedId, setSubmittedId] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  function fillExample() {
    setName('Morgan Reyes (example data)')
    setEmail('morgan.reyes@example.com')
    setCompany('Example US SMB (example data)')
    setNeed('GoHighLevel CRM & AI receptionist (example data)')
    setErrorMsg(null)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErrorMsg(null)
    if (!name.trim() || !email.trim() || !company.trim()) {
      setErrorMsg('Please fill out name, email, and company.')
      return
    }
    const res = await submitWorldContact({
      name: name.trim(),
      email: email.trim(),
      company: company.trim(),
      need: need.trim(),
      source: 'norton_world_html',
      honeypot,
    })
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Unable to submit.')
      return
    }
    setSubmittedId(res.ghl_contact_id ?? 'submitted')
  }

  const serviceZones = ZONES.filter((z) => z.id !== 'courtyard' && z.id !== 'dock')

  return (
    <div className="relative min-h-screen bg-[#080d12] text-white overflow-x-hidden">
      <a
        href="#html-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#e7a95b] focus:text-black focus:rounded-lg"
      >
        Skip to content
      </a>

      {/* Interactive Three.js Gyroscope & Wireframe Terrain Background */}
      <Suspense fallback={null}>
        <LazyHtmlLandingCanvas reducedMotion={reducedMotion} />
      </Suspense>

      {/* Sticky Glass Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#080d12]/70 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#e7a95b] shadow-[0_0_12px_#e7a95b]" />
            <span className="font-bold text-base sm:text-lg tracking-tight">Nicolás Norton</span>
            <span className="hidden sm:inline text-[11px] font-mono uppercase tracking-widest text-slate-400">
              WebGL Studio
            </span>
          </div>

          <nav className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-slate-300" aria-label="Landing">
            <a href="#html-services" className="hover:text-white transition-colors">Services</a>
            <a href="#html-work" className="hover:text-white transition-colors">Work &amp; Demos</a>
            <a href="#html-contact" className="hover:text-white transition-colors">Contact</a>
            <button
              type="button"
              onClick={onEnter3D}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#e7a95b] text-[#0e1418] font-semibold text-xs cursor-pointer hover:brightness-105 shadow-lg shadow-[#e7a95b]/20"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{reducedMotion ? '3D World (Reduced)' : 'Play 3D World'}</span>
            </button>
          </nav>
        </div>
      </header>

      <main id="html-main" className="relative z-10 max-w-6xl mx-auto px-5 pb-20 space-y-24">
        {/* Dramatic Three.js Hero */}
        <section className="min-h-[78vh] py-12 flex flex-col justify-center space-y-8">
          <div className="space-y-5 max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs world-glass border-[#e7a95b]/40 text-[#fde68a]">
              <Sparkles className="w-3.5 h-3.5 text-[#e7a95b]" />
              <span>Ecuador-Based Builder • Serving US Small Businesses • $50/hour</span>
            </span>

            <h1 className="text-4xl sm:text-6xl font-semibold tracking-tight leading-[1.04]">
              Full-stack growth systems,{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#f3c37f] via-[#e7a95b] to-[#fb923c]">
                high-speed websites
              </span>
              , and grounded AI.
            </h1>

            <p className="text-slate-300 max-w-2xl text-base sm:text-lg leading-relaxed">
              Interactive Three.js landing edition of Nicolás Norton&rsquo;s 4-island 3D archipelago. Move your pointer or scroll to choreograph the 3D scene—or jump straight into the drivable rover world.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onEnter3D}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#e7a95b] text-[#0e1418] font-semibold text-sm cursor-pointer hover:brightness-105 shadow-xl shadow-[#e7a95b]/25 transition-all"
              >
                <Compass className="w-4 h-4" />
                <span>Launch Playable 3D Archipelago</span>
              </button>
              <a
                href="#html-contact"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full world-glass hover:border-[#e7a95b]/60 text-sm font-medium text-white transition-colors"
              >
                <span>Start a Project ($50/hr)</span>
              </a>
            </div>
          </div>

          {/* Capability Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
            <div className="rounded-2xl world-glass p-4 flex items-start gap-3">
              <Terminal className="w-5 h-5 text-[#e7a95b] shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-mono uppercase tracking-wider text-slate-400">Intake &amp; CRM</div>
                <div className="text-sm font-medium text-white mt-0.5">GoHighLevel &amp; HubSpot Automation</div>
              </div>
            </div>
            <div className="rounded-2xl world-glass p-4 flex items-start gap-3">
              <Layers className="w-5 h-5 text-[#fb7185] shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-mono uppercase tracking-wider text-slate-400">Web Architecture</div>
                <div className="text-sm font-medium text-white mt-0.5">React, TypeScript, Vite &amp; WebGL</div>
              </div>
            </div>
            <div className="rounded-2xl world-glass p-4 flex items-start gap-3">
              <Cpu className="w-5 h-5 text-[#a78bfa] shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-mono uppercase tracking-wider text-slate-400">Applied AI</div>
                <div className="text-sm font-medium text-white mt-0.5">KB-Grounded Receptionists &amp; Guardrails</div>
              </div>
            </div>
          </div>
        </section>

        {/* Services / Archipelago Zones */}
        <section id="html-services" className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-[#e7a95b]">
                01 • Archipelago Capabilities
              </span>
              <h2 className="text-2xl sm:text-3xl font-semibold mt-1">Services &amp; Systems</h2>
            </div>
            <p className="text-xs text-slate-400 max-w-sm">
              Every service corresponds to an interactive island district inside the 3D world.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {serviceZones.map((zone, idx) => (
              <div
                key={zone.id}
                className="rounded-2xl world-glass p-5 hover:border-white/25 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider" style={{ color: zone.color }}>
                      <span className="w-2 h-2 rounded-full" style={{ background: zone.color }} />
                      <span>{zone.subtitle}</span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-500">0{idx + 1}</span>
                  </div>
                  <h3 className="mt-3 text-lg font-medium text-white">{zone.name}</h3>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">{zone.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Allowed Work + Labeled Fictional Demos */}
        <section id="html-work" className="space-y-6">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-[#e7a95b]">
              02 • Production &amp; Reference Builds
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold mt-1">Selected Work &amp; Fictional Demos</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ALLOWED_PROJECTS.map((proj) => (
              <article
                key={proj.id}
                className="rounded-2xl world-glass p-5 flex flex-col justify-between hover:border-white/25 transition-colors"
              >
                <div>
                  <span
                    className={`inline-block text-[11px] font-medium px-2.5 py-0.5 rounded-full mb-2.5 ${
                      proj.isDemo
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                        : 'bg-white/10 text-slate-200'
                    }`}
                  >
                    {proj.isDemo ? 'Fictional Demo' : 'Real Project'}
                  </span>
                  <div className="text-xs text-slate-400">{proj.category}</div>
                  <h3 className="mt-1 text-lg font-medium text-white">{proj.name}</h3>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">{proj.description}</p>
                </div>
                {proj.external && (
                  <div className="mt-4 pt-3 border-t border-white/10">
                    <a
                      href={proj.href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#e7a95b] hover:underline"
                    >
                      <span>{proj.isDemo ? 'Open Live Demo' : 'Visit Live Site'}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>

        {/* Contact Form */}
        <section id="html-contact" className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
          <div className="lg:col-span-2 space-y-3">
            <span className="text-xs font-mono uppercase tracking-widest text-[#e7a95b]">
              03 • Direct Inquiry
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold">Contact &amp; Booking</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              $50/hour flat rate for design, full-stack engineering, CRM wiring, and AI implementation. Same GoHighLevel-backed endpoint as the 3D Contact Dock.{' '}
              {mockMode ? '(Demo Mock Mode active.)' : ''}
            </p>
          </div>

          <div className="lg:col-span-3">
            {submittedId ? (
              <div className="rounded-2xl world-glass border-[#e7a95b]/50 p-6 space-y-3">
                <div className="text-[#e7a95b] font-medium">Inquiry Received</div>
                <p className="text-sm text-slate-200 font-mono">Contact ID: {submittedId}</p>
                <button
                  type="button"
                  onClick={() => setSubmittedId(null)}
                  className="px-4 py-2 rounded-full bg-white text-black text-xs font-medium cursor-pointer"
                >
                  Send Another
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="rounded-2xl world-glass p-6 space-y-4">
                <button
                  type="button"
                  onClick={fillExample}
                  className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-xs text-slate-200 cursor-pointer"
                >
                  Fill Example Data
                </button>

                <div className="hidden" aria-hidden="true">
                  <input type="text" tabIndex={-1} value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="html-name" className="block text-xs text-slate-300 mb-1">Name</label>
                    <input
                      id="html-name"
                      autoComplete="name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-black/50 border border-white/15 text-white focus-visible:outline-2 focus-visible:outline-[#e7a95b] focus-visible:outline-offset-2"
                    />
                  </div>
                  <div>
                    <label htmlFor="html-email" className="block text-xs text-slate-300 mb-1">Email</label>
                    <input
                      id="html-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-black/50 border border-white/15 text-white focus-visible:outline-2 focus-visible:outline-[#e7a95b] focus-visible:outline-offset-2"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="html-company" className="block text-xs text-slate-300 mb-1">Company</label>
                    <input
                      id="html-company"
                      autoComplete="organization"
                      required
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-black/50 border border-white/15 text-white focus-visible:outline-2 focus-visible:outline-[#e7a95b] focus-visible:outline-offset-2"
                    />
                  </div>
                  <div>
                    <label htmlFor="html-need" className="block text-xs text-slate-300 mb-1">Primary Need</label>
                    <input
                      id="html-need"
                      required
                      value={need}
                      onChange={(e) => setNeed(e.target.value)}
                      className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-black/50 border border-white/15 text-white focus-visible:outline-2 focus-visible:outline-[#e7a95b] focus-visible:outline-offset-2"
                    />
                  </div>
                </div>

                {errorMsg && <p role="alert" className="text-xs text-amber-300">{errorMsg}</p>}

                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-[#e7a95b] text-[#0e1418] font-semibold text-sm cursor-pointer hover:brightness-105"
                >
                  Send Inquiry
                </button>
              </form>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}
