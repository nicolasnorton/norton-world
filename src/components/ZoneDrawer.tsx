import { ArrowUpRight, CheckCircle2, MessageCircle, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { AI_AUTOMATION_PILLARS, ALLOWED_PROJECTS, ZONES } from '../data/worldData'
import { getWhatsAppUrl } from '../lib/whatsappLink'
import { isMockModeEnabled, submitWorldContact } from '../lib/worldContactApi'

interface ZoneDrawerProps {
  zoneId: string | null
  onClose: () => void
  onOpenHtmlFallback: () => void
}

export function ZoneDrawer({ zoneId, onClose, onOpenHtmlFallback }: ZoneDrawerProps) {
  const mockMode = isMockModeEnabled()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [company, setCompany] = useState('')
  const [need, setNeed] = useState('CRM & Lead Gen')
  const [honeypot, setHoneypot] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [sentId, setSentId] = useState<string | null>(null)

  if (!zoneId) return null

  const zone = ZONES.find((z) => z.id === zoneId)
  if (!zone) return null

  const projects = ALLOWED_PROJECTS.filter((p) => p.zoneId === zone.id)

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
      setErrorMsg('Please enter your name, email, and company.')
      return
    }
    setSubmitting(true)
    const res = await submitWorldContact({
      name: name.trim(),
      email: email.trim(),
      company: company.trim(),
      need: need.trim(),
      source: 'norton_world',
      honeypot,
    })
    setSubmitting(false)
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Unable to submit inquiry.')
      return
    }
    setSentId(res.ghl_contact_id ?? 'sent')
  }

  return (
    <aside
      aria-label={`${zone.name} details`}
      className="pointer-events-auto fixed z-30 top-[4.4rem] inset-x-3 sm:inset-x-auto sm:top-auto sm:bottom-20 sm:right-4 sm:w-[360px] max-h-[44vh] sm:max-h-[66vh] overflow-y-auto rounded-2xl world-glass p-4 text-white shadow-2xl"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.14em]" style={{ color: zone.color }}>
            <span className="w-2 h-2 rounded-full" style={{ background: zone.color }} />
            <span>{zone.subtitle}</span>
          </div>
          <h2 className="mt-1 text-base sm:text-lg font-semibold leading-tight">{zone.name}</h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close zone panel"
          className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white/80 cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="mt-2 text-xs sm:text-[13px] text-slate-300 leading-relaxed">{zone.description}</p>

      {/* AI Automation Capabilities inside AI Automation Hub */}
      {zone.id === 'ailab' && (
        <div className="mt-3.5 space-y-2">
          <div className="text-[10.5px] font-mono uppercase tracking-[0.1em] text-emerald-400">
            Core AI Automation Services
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {AI_AUTOMATION_PILLARS.map((pillar) => (
              <div key={pillar.id} className="rounded-lg bg-emerald-500/10 border border-emerald-400/25 px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-white">{pillar.title}</span>
                  <span className="text-[9.5px] font-mono text-emerald-300">{pillar.code}</span>
                </div>
                <div className="text-[10px] font-mono text-sky-300/90 mt-0.5">{pillar.pipeline}</div>
              </div>
            ))}
          </div>
          <a
            href={getWhatsAppUrl('Hi Nicolás, I explored your AI Automation Hub and want to automate a workflow.')}
            target="_blank"
            rel="noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#051a12] font-semibold text-xs transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Automate My Workflow (WhatsApp)</span>
          </a>
        </div>
      )}

      {/* Projects inside this zone */}
      {projects.length > 0 && (
        <div className="mt-3.5 space-y-2.5">
          {projects.map((proj) => (
            <div key={proj.id} className="rounded-xl bg-black/45 border border-white/10 p-3">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[9.5px] uppercase tracking-wider px-2 py-0.5 rounded-full ${
                    proj.isDemo
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                      : 'bg-white/10 text-slate-200'
                  }`}
                >
                  {proj.isDemo ? 'Fictional Demo' : 'Real Project'}
                </span>
                {proj.external && (
                  <a
                    href={proj.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#e7a95b] hover:underline"
                  >
                    <span>{proj.isDemo ? 'Live Demo' : 'Visit Site'}</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </a>
                )}
              </div>
              <div className="mt-1.5 font-semibold text-xs text-white">{proj.name}</div>
              <p className="mt-0.5 text-[11.5px] text-slate-300 leading-snug">{proj.description}</p>
            </div>
          ))}
        </div>
      )}

      {/* Courtyard action */}
      {zone.id === 'courtyard' && (
        <div className="mt-3.5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenHtmlFallback}
            className="px-3.5 py-1.5 rounded-full bg-[#e7a95b] text-[#0e1418] text-xs font-semibold cursor-pointer hover:brightness-105"
          >
            Open HTML Work Page
          </button>
          <a
            href="https://services-site-1i7.pages.dev/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-medium"
          >
            <span>Services Site</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      {/* Contact Dock GHL-backed form + Instant WhatsApp */}
      {zone.id === 'dock' && (
        <div className="mt-3.5 pt-3.5 border-t border-white/10">
          <a
            href={getWhatsAppUrl('Hi Nicolás, I explored norton-world and want to discuss a project.')}
            target="_blank"
            rel="noreferrer"
            className="mb-3 w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#051a12] font-semibold text-xs shadow-lg shadow-emerald-500/20 transition-colors"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>Instant Chat on WhatsApp</span>
          </a>

          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-[11px] text-slate-300">
              $50/hour flat rate {mockMode ? '• Demo Mock Mode' : ''}
            </span>
            <button
              type="button"
              onClick={fillExample}
              className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 text-[10.5px] text-slate-200 cursor-pointer"
            >
              Fill Example
            </button>
          </div>

          {sentId ? (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                <CheckCircle2 className="w-4 h-4" />
                <span>Inquiry Sent!</span>
              </div>
              <p className="text-[11px] font-mono text-slate-200 break-all">ID: {sentId}</p>
              <button
                type="button"
                onClick={() => setSentId(null)}
                className="text-[11px] text-[#e7a95b] hover:underline cursor-pointer"
              >
                Send another
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-2">
              <div className="hidden" aria-hidden="true">
                <input type="text" tabIndex={-1} value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
              </div>
              <input
                type="text"
                autoComplete="name"
                required
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg px-3 py-1.5 text-xs bg-black/55 border border-white/15 text-white focus-visible:outline-2 focus-visible:outline-[#e7a95b]"
              />
              <input
                type="email"
                autoComplete="email"
                required
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg px-3 py-1.5 text-xs bg-black/55 border border-white/15 text-white focus-visible:outline-2 focus-visible:outline-[#e7a95b]"
              />
              <input
                type="text"
                autoComplete="organization"
                required
                placeholder="Company"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="w-full rounded-lg px-3 py-1.5 text-xs bg-black/55 border border-white/15 text-white focus-visible:outline-2 focus-visible:outline-[#e7a95b]"
              />
              <input
                type="text"
                required
                placeholder="What do you need?"
                value={need}
                onChange={(e) => setNeed(e.target.value)}
                className="w-full rounded-lg px-3 py-1.5 text-xs bg-black/55 border border-white/15 text-white focus-visible:outline-2 focus-visible:outline-[#e7a95b]"
              />
              {errorMsg && <p role="alert" className="text-[11px] text-amber-300">{errorMsg}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2 rounded-lg bg-[#e7a95b] text-[#0e1418] font-semibold text-xs cursor-pointer hover:brightness-105 disabled:opacity-60"
              >
                {submitting ? 'Sending…' : 'Send Project Inquiry'}
              </button>
            </form>
          )}
        </div>
      )}
    </aside>
  )
}
