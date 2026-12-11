import { latLonTuple, surfacePositionTuple } from '../world/planetMath'

export type TimeOfDay = 'golden' | 'day' | 'twilight'
export type CameraMode = 'chase' | 'hood' | 'isometric' | 'cinematic'
export type CarModelId = 'rover' | 'gt' | 'cyber' | 'retro'

export const CAR_MODELS: {
  id: CarModelId
  label: string
  shortLabel: string
  tagline: string
  accent: string
}[] = [
  { id: 'rover', label: 'Safari Rover', shortLabel: 'Rover', tagline: 'Expedition 4x4', accent: '#e7a95b' },
  { id: 'gt', label: 'Apex GT', shortLabel: 'GT', tagline: 'Track Supercar', accent: '#ef4444' },
  { id: 'cyber', label: 'Cyber Buggy', shortLabel: 'Cyber', tagline: 'Neon Dune Rail', accent: '#38bdf8' },
  { id: 'retro', label: 'Surf Van', shortLabel: 'Van', tagline: 'Coastal Camper', accent: '#14b8a6' },
]

export const CAMERA_MODES: {
  id: CameraMode
  label: string
  shortLabel: string
  description: string
}[] = [
  { id: 'chase', label: 'Chase', shortLabel: 'Chase', description: 'Follows behind car' },
  { id: 'hood', label: 'Hood', shortLabel: 'Hood', description: 'Over-the-hood view' },
  { id: 'isometric', label: 'Globe Iso', shortLabel: 'Globe', description: 'Orbital small-planet overview' },
  { id: 'cinematic', label: 'Cinematic', shortLabel: 'Cine', description: 'Low sweeping hero angle' },
]

export interface ZoneDef {
  id: string
  name: string
  shortName: string
  subtitle: string
  lat: number
  lon: number
  dir: [number, number, number]
  position: [number, number, number]
  radius: number
  color: string
  description: string
}

export interface ProjectItem {
  id: string
  name: string
  category: string
  isDemo: boolean
  zoneId: string
  position: [number, number, number]
  billboardDir: [number, number, number]
  billboardTargetDir: [number, number, number]
  iframeAllowed: boolean
  description: string
  href: string
  previewImage: string
  domainLabel: string
  external?: boolean
}

function makeZone(
  id: string,
  name: string,
  shortName: string,
  subtitle: string,
  lat: number,
  lon: number,
  radius: number,
  color: string,
  description: string
): ZoneDef {
  const dir = latLonTuple(lat, lon)
  return {
    id,
    name,
    shortName,
    subtitle,
    lat,
    lon,
    dir,
    position: surfacePositionTuple(dir),
    radius,
    color,
    description,
  }
}

export const ZONES: ZoneDef[] = [
  makeZone(
    'courtyard',
    'Landing Courtyard',
    'Courtyard',
    'North Pole • Ecuador → US SMBs',
    90,
    0,
    8.5,
    '#e7a95b',
    'Ecuador-based builder helping US small businesses with lead generation, CRM, Google & Meta ads, websites, and AI implementation ($50/hour).'
  ),
  makeZone(
    'leadgen',
    'Lead Gen Boulevard',
    'Lead Gen',
    'Speed-to-Lead & Intake',
    62,
    -132,
    8.0,
    '#f59e0b',
    'Landing pages wired to instant SMS, email, and 30-minute estimate booking so new leads never wait.'
  ),
  makeZone(
    'crm',
    'CRM Workshop',
    'CRM',
    'GoHighLevel & HubSpot',
    62,
    -48,
    8.0,
    '#38bdf8',
    'Clean pipeline stages (New, Qualified, Booked), missed-call text-back, and calendar routing.'
  ),
  makeZone(
    'ads',
    'Ads Continent',
    'Ads',
    'Google & Meta Reporting',
    0,
    0,
    9.0,
    '#34d399',
    'Spend, leads, and cost per qualified lead tracked cleanly across the East Bridge with transparent Example data separation.'
  ),
  makeZone(
    'atelier',
    'Website Atelier',
    'Atelier',
    'Fast Static & Product Builds',
    0,
    180,
    9.5,
    '#fb7185',
    'React, TypeScript, Vite, and Tailwind sites built for clarity, craft, and conversion on the West Continent.'
  ),
  makeZone(
    'ailab',
    'AI Automation Hub',
    'AI Auto',
    'AI Agents, n8n/Make & Voice Receptionists',
    0,
    -90,
    9.0,
    '#10B981',
    'End-to-end AI automation systems: autonomous lead triage, n8n/Make/API workflows, 24/7 KB-grounded receptionists, and CRM sync with human handoff.'
  ),
  makeZone(
    'dock',
    'Contact Dock',
    'Contact',
    '$50/hour • WhatsApp & GHL Form',
    57.5,
    90,
    7.2,
    '#f97316',
    'Send a project inquiry into GoHighLevel or message instantaneously on WhatsApp.'
  ),
]

export interface AiAutomationPillar {
  id: string
  code: string
  title: string
  pipeline: string
  summary: string
}

export const AI_AUTOMATION_PILLARS: AiAutomationPillar[] = [
  {
    id: 'lead-triage',
    code: '01 // LEAD_TRIAGE',
    title: 'Autonomous Lead Qualification',
    pipeline: 'FORM / SMS / WHATSAPP → LLM → CRM',
    summary:
      'Instant multi-channel intake that qualifies budget, urgency, and service fit in under 15 seconds and books straight into your calendar.',
  },
  {
    id: 'kb-receptionists',
    code: '02 // VOICE_&_CHAT_AI',
    title: '24/7 Grounded AI Receptionists',
    pipeline: 'CALL / CHAT → VERIFIED_KB → HANDOFF',
    summary:
      'Assistants locked strictly to your verified business knowledge base with 911/emergency safety guardrails and warm escalation to staff.',
  },
  {
    id: 'workflow-ops',
    code: '03 // WORKFLOW_OPS',
    title: 'n8n, Make & Custom API Pipelines',
    pipeline: 'TRIGGER → ENRICH → DOCUMENT → NOTIFY',
    summary:
      'Zero-manual-entry automations connecting webhooks, Supabase, Stripe, email, and WhatsApp alerts for proposals, onboarding, and follow-ups.',
  },
  {
    id: 'crm-attribution',
    code: '04 // ATTRIBUTION_SYNC',
    title: 'CRM & Ad Conversion Sync',
    pipeline: 'AI_OUTCOME → GHL / HUBSPOT → ADS_API',
    summary:
      'Every AI conversation summary, booked estimate, and closed deal is logged into pipeline stages and fed back to Google & Meta Ads.',
  },
]

export const ALLOWED_PROJECTS: ProjectItem[] = [
  {
    id: 'mm-centro',
    name: 'MM Centro Estético',
    category: 'Aesthetic clinic & intake web build',
    isDemo: false,
    zoneId: 'atelier',
    position: [-25, 1.8, 2],
    billboardDir: latLonTuple(71, -112),
    billboardTargetDir: latLonTuple(88, 90),
    iframeAllowed: true,
    description: 'Interactive skin assessment concept and clinical treatment booking flow for Mónica Mejía in Cuenca.',
    href: 'https://mm-centro-estetico.nicolasnorton.workers.dev/',
    previewImage: '/previews/mm-centro.jpg',
    domainLabel: 'mm-centro-estetico.nicolasnorton.workers.dev',
    external: true,
  },
  {
    id: 'figowebs',
    name: 'FigoWebs (Lasintentica)',
    category: 'Independent web design studio',
    isDemo: false,
    zoneId: 'atelier',
    position: [-20, 1.8, 8],
    billboardDir: latLonTuple(71, -68),
    billboardTargetDir: latLonTuple(88, 90),
    iframeAllowed: true,
    description: 'Bespoke studio showcase with an interactive draggable wall of custom client and concept websites.',
    href: 'https://www.lasintentica.com/',
    previewImage: '/previews/lasintentica.jpg',
    domainLabel: 'lasintentica.com',
    external: true,
  },
  {
    id: 'himiko',
    name: 'HIMIKO',
    category: 'Visual creators society & 3D web',
    isDemo: false,
    zoneId: 'atelier',
    position: [-14, 1.8, 14],
    billboardDir: latLonTuple(8, 158),
    billboardTargetDir: latLonTuple(14, 180),
    iframeAllowed: false,
    description: 'High-contrast 3D showcase and visual identity build for HIMIKO — A Society of Visual Creators.',
    href: 'https://himikostudio.com/',
    previewImage: '/previews/himiko.jpg',
    domainLabel: 'himikostudio.com',
    external: true,
  },
  {
    id: 'polinauta',
    name: 'Polinauta',
    category: 'Political data & strategy platform',
    isDemo: false,
    zoneId: 'atelier',
    position: [-14, 1.8, 2],
    billboardDir: latLonTuple(-10, 160),
    billboardTargetDir: latLonTuple(12, 180),
    iframeAllowed: true,
    description:
      'Digital political consultancy platform for Latin America featuring data intelligence, strategy, and Simulador Social.',
    href: 'https://polinauta.com/',
    previewImage: '/previews/polinauta.jpg',
    domainLabel: 'polinauta.com',
    external: true,
  },
  {
    id: 'vinardos',
    name: 'Vinardos',
    category: 'Curated wine commerce & discovery',
    isDemo: false,
    zoneId: 'atelier',
    position: [-25, 1.8, 13],
    billboardDir: latLonTuple(-10, -160),
    billboardTargetDir: latLonTuple(12, 180),
    iframeAllowed: false,
    description: 'Curated wine catalog, tasting discovery flow, and sommelier ordering journey for Vinardos.',
    href: 'https://vinardos.com/',
    previewImage: '/previews/vinardos.jpg',
    domainLabel: 'vinardos.com',
    external: true,
  },
  {
    id: 'hea-academiabs',
    name: 'Certificación HEA',
    category: 'GoHighLevel / Kajabi landing page & funnel',
    isDemo: false,
    zoneId: 'leadgen',
    position: [-14, 1.8, -14],
    billboardDir: latLonTuple(57, -114),
    billboardTargetDir: latLonTuple(70, -132),
    iframeAllowed: false,
    description:
      'High-converting GoHighLevel and Kajabi landing page and enrollment funnel for Academia Buscando Sentido (Certificación HEA).',
    href: 'https://hea.academiabs.com/',
    previewImage: '/previews/hea-academiabs.jpg',
    domainLabel: 'hea.academiabs.com',
    external: true,
  },
  {
    id: 'metazesta',
    name: 'Metazesta — Field Dossier',
    category: 'Interactive editorial & WebGL experience',
    isDemo: false,
    zoneId: 'atelier',
    position: [-18, 1.8, 10],
    billboardDir: latLonTuple(16, 160),
    billboardTargetDir: latLonTuple(14, 180),
    iframeAllowed: true,
    description:
      'Interactive editorial field dossier with liquid-glass controls, procedural rain physics, and atmospheric WebGL storytelling.',
    href: 'https://metazesta.nicolasnorton.workers.dev/',
    previewImage: '/previews/metazesta.jpg',
    domainLabel: 'metazesta.nicolasnorton.workers.dev',
    external: true,
  },
  {
    id: 'ridgeline-hvac',
    name: 'Ridgeline Heating & Air (Demo)',
    category: 'Fictional HVAC speed-to-lead sandbox',
    isDemo: true,
    zoneId: 'leadgen',
    position: [-16, 1.8, -20],
    billboardDir: latLonTuple(57, -150),
    billboardTargetDir: latLonTuple(70, -132),
    iframeAllowed: true,
    description: 'Fictional Charlotte HVAC demo wired to Supabase, GoHighLevel pipeline stages, SMS/email, and booking.',
    href: 'https://ridgeline-hvac.pages.dev/',
    previewImage: '/previews/ridgeline-hvac.jpg',
    domainLabel: 'ridgeline-hvac.pages.dev',
    external: true,
  },
  {
    id: 'willowbrook-dental',
    name: 'Willowbrook Family Dental (Demo)',
    category: 'Fictional AI dental receptionist',
    isDemo: true,
    zoneId: 'ailab',
    position: [14, 1.8, 23],
    billboardDir: latLonTuple(-6, -110),
    billboardTargetDir: latLonTuple(14, -90),
    iframeAllowed: true,
    description: 'Fictional Austin dental demo with fixed knowledge base, 911 guardrails, calendar booking, and human handoff.',
    href: 'https://willowbrook-dental-d1d.pages.dev/',
    previewImage: '/previews/willowbrook-dental.jpg',
    domainLabel: 'willowbrook-dental-d1d.pages.dev',
    external: true,
  },
  {
    id: 'beacon-ai',
    name: 'Beacon AI (Demo)',
    category: 'Fictional AI receptionist platform',
    isDemo: true,
    zoneId: 'ailab',
    position: [0, 1.8, -172],
    billboardDir: latLonTuple(-6, -70),
    billboardTargetDir: latLonTuple(14, -90),
    iframeAllowed: true,
    description: 'AI receptionist landing experience demonstrating fixed-KB answers, GoHighLevel booking, and escalation rules.',
    href: 'https://beacon-ai-273.pages.dev/',
    previewImage: '/previews/beacon-ai.jpg',
    domainLabel: 'beacon-ai-273.pages.dev',
    external: true,
  },
  {
    id: 'ridgeline-insights',
    name: 'Ridgeline Ads & Lead Reporting (Demo)',
    category: 'Fictional CPQL & GA4 reporting ledger',
    isDemo: true,
    zoneId: 'ads',
    position: [26, 1.8, 4],
    billboardDir: latLonTuple(-8, 18),
    billboardTargetDir: latLonTuple(14, 0),
    iframeAllowed: true,
    description: 'Fictional CPQL reporting dashboard pairing live demo GA4 events with transparently labeled Example data.',
    href: 'https://ridgeline-insights.pages.dev/',
    previewImage: '/previews/ridgeline-insights.jpg',
    domainLabel: 'ridgeline-insights.pages.dev',
    external: true,
  },
]
