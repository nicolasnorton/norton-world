import { ArrowUpRight } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { ALLOWED_PROJECTS, ZONES } from '../data/worldData'
import { isMockModeEnabled, submitWorldContact } from '../lib/worldContactApi'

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

  return (
    <div className="min-h-screen bg-[#0b1116] text-white">
      <a
        href="#html-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#e7a95b] focus:text-black focus:rounded-lg"
      >
        Skip to content
      </a>

      <header className="border-b border-white/10 bg-[#0b1116]/90 sticky top-0 z-40 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-[#e7a95b]" />
            <span className="font-bold text-lg tracking-tight">Nicolás Norton</span>
            <span className="text-xs text-slate-400">Editorial Portfolio</span>
          </div>

          <nav className="flex flex-wrap items-center gap-4 text-sm text-slate-300" aria-label="Fallback">
            <a href="#html-services" className="hover:text-white">Services</a>
            <a href="#html-work" className="hover:text-white">Work &amp; Demos</a>
            <a href="#html-contact" className="hover:text-white">Contact</a>
            <button
              type="button"
              onClick={onEnter3D}
              className="px-4 py-1.5 rounded-full bg-[#e7a95b] text-[#0e1418] font-medium text-xs cursor-pointer hover:brightness-105"
            >
              {reducedMotion ? 'Enter 3D World (Reduced Motion)' : 'Enter 3D World'}
            </button>
          </nav>
        </div>
      </header>

      <main id="html-main" className="max-w-5xl mx-auto px-5 py-12 space-y-16">
        {/* Intro */}
        <section className="space-y-4">
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs bg-white/5 border border-[#e7a95b]/30 text-[#e7a95b]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#e7a95b]" />
            Ecuador-Based Builder • Serving US Small Businesses • $50/hour
          </span>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.08]">
            Lead generation, CRM, Google &amp; Meta ads, websites, and AI implementation.
          </h1>
          <p className="text-slate-300 max-w-2xl text-base leading-relaxed">
            This is the indexable, keyboard-friendly HTML version of Nicolás Norton&rsquo;s 3D portfolio world—built for recruiters, busy clients, and reduced-motion preferences.
          </p>
        </section>

        {/* Services / Zones */}
        <section id="html-services" className="space-y-6">
          <h2 className="text-2xl font-semibold">Services &amp; Capabilities</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ZONES.filter((z) => z.id !== 'courtyard' && z.id !== 'dock').map((zone) => (
              <div key={zone.id} className="rounded-2xl world-glass p-5">
                <div className="flex items-center gap-2 text-xs uppercase tracking-wider" style={{ color: zone.color }}>
                  <span className="w-1.5 h-1.5 rounded-full" style={{ background: zone.color }} />
                  <span>{zone.subtitle}</span>
                </div>
                <h3 className="mt-2 text-lg font-medium">{zone.name}</h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">{zone.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Allowed Work + Labeled Fictional Demos */}
        <section id="html-work" className="space-y-6">
          <h2 className="text-2xl font-semibold">Selected Work &amp; Fictional Demos</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ALLOWED_PROJECTS.map((proj) => (
              <article key={proj.id} className="rounded-2xl world-glass p-5 flex flex-col justify-between">
                <div>
                  <span
                    className={`inline-block text-[11px] font-medium px-2.5 py-0.5 rounded-full mb-2 ${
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
                      <span>Open Live Demo</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>

        {/* Contact Form */}
        <section id="html-contact" className="space-y-5 max-w-2xl">
          <h2 className="text-2xl font-semibold">Contact &amp; Booking ($50/hour)</h2>
          <p className="text-sm text-slate-300">
            Same GoHighLevel-backed endpoint as the 3D Contact Dock. {mockMode ? '(Demo Mock Mode active.)' : ''}
          </p>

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
                className="px-6 py-2.5 rounded-full bg-[#e7a95b] text-[#0e1418] font-medium text-sm cursor-pointer hover:brightness-105"
              >
                Send Inquiry
              </button>
            </form>
          )}
        </section>
      </main>
    </div>
  )
}
