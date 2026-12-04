export type TimeOfDay = 'golden' | 'day' | 'twilight'
export type CameraMode = 'chase' | 'hood' | 'isometric' | 'cinematic'

export const CAMERA_MODES: {
  id: CameraMode
  label: string
  shortLabel: string
  description: string
}[] = [
  { id: 'chase', label: 'Chase', shortLabel: 'Chase', description: 'Follows behind rover' },
  { id: 'hood', label: 'Hood', shortLabel: 'Hood', description: 'Over-the-hood driver view' },
  { id: 'isometric', label: 'Isometric', shortLabel: 'Iso', description: 'Classic diorama overview' },
  { id: 'cinematic', label: 'Cinematic', shortLabel: 'Cine', description: 'Low sweeping hero angle' },
]

export interface ZoneDef {
  id: string
  name: string
  shortName: string
  subtitle: string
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
  description: string
  href: string
  external?: boolean
}

export const ZONES: ZoneDef[] = [
  {
    id: 'courtyard',
    name: 'Landing Courtyard',
    shortName: 'Courtyard',
    subtitle: 'Nicolás Norton • Ecuador → US SMBs',
    position: [0, 0, 0],
    radius: 8.5,
    color: '#e7a95b',
    description:
      'Ecuador-based builder helping US small businesses with lead generation, CRM, Google & Meta ads, websites, and AI implementation ($50/hour).',
  },
  {
    id: 'leadgen',
    name: 'Lead Gen Boulevard',
    shortName: 'Lead Gen',
    subtitle: 'Speed-to-Lead & Intake',
    position: [-48, 0, -44],
    radius: 8.0,
    color: '#f59e0b',
    description:
      'Landing pages wired to instant SMS, email, and 30-minute estimate booking so new leads never wait.',
  },
  {
    id: 'crm',
    name: 'CRM Workshop',
    shortName: 'CRM',
    subtitle: 'GoHighLevel & HubSpot',
    position: [48, 0, -44],
    radius: 8.0,
    color: '#38bdf8',
    description:
      'Clean pipeline stages (New, Qualified, Booked), missed-call text-back, and calendar routing.',
  },
  {
    id: 'ads',
    name: 'Ads Island',
    shortName: 'Ads',
    subtitle: 'Google & Meta Reporting',
    position: [178, 0, 8],
    radius: 9.0,
    color: '#34d399',
    description:
      'Spend, leads, and cost per qualified lead tracked cleanly across the East Bridge with transparent Example data separation.',
  },
  {
    id: 'atelier',
    name: 'Website Atelier Island',
    shortName: 'Atelier',
    subtitle: 'Fast Static & Product Builds',
    position: [-178, 0, 16],
    radius: 9.5,
    color: '#fb7185',
    description:
      'React, TypeScript, Vite, and Tailwind sites built for clarity, craft, and conversion on the West Island.',
  },
  {
    id: 'ailab',
    name: 'AI Lab Island',
    shortName: 'AI Lab',
    subtitle: 'KB-Grounded Receptionists',
    position: [0, 0, -178],
    radius: 9.0,
    color: '#a78bfa',
    description:
      'Fixed knowledge-base assistants with 911 safety guardrails and human handoff tasks on the North Island.',
  },
  {
    id: 'dock',
    name: 'Contact Dock',
    shortName: 'Contact',
    subtitle: '$50/hour • GHL-Backed Form',
    position: [0, 0, 66],
    radius: 8.5,
    color: '#f97316',
    description:
      'Send a project inquiry directly into GoHighLevel or explore the Three.js landing portfolio view.',
  },
]

export const ALLOWED_PROJECTS: ProjectItem[] = [
  {
    id: 'mm-centro',
    name: 'MM Centro Estético',
    category: 'Client Project • Web & Intake',
    isDemo: false,
    zoneId: 'atelier',
    position: [-25, 1.8, 2],
    description: 'Web presence and service inquiry flow for an aesthetic clinic.',
    href: '#html-work',
  },
  {
    id: 'vinardos',
    name: 'Vinardos',
    category: 'Client Project • Brand & Web',
    isDemo: false,
    zoneId: 'atelier',
    position: [-25, 1.8, 13],
    description: 'Structured web experience and customer journey for Vinardos.',
    href: '#html-work',
  },
  {
    id: 'himiko',
    name: 'HIMIKO',
    category: 'Client Project • Web & Product',
    isDemo: false,
    zoneId: 'atelier',
    position: [-14, 1.8, 14],
    description: 'Frontend implementation and product presentation for HIMIKO.',
    href: '#html-work',
  },
  {
    id: 'kirupet',
    name: 'KIRUPET',
    category: 'Client Project • Pet App',
    isDemo: false,
    zoneId: 'atelier',
    position: [-14, 1.8, 2],
    description: 'Product interface and user flows for the KIRUPET pet app.',
    href: '#html-work',
  },
  {
    id: 'ridgeline-hvac',
    name: 'Ridgeline Heating & Air (Demo)',
    category: 'Fictional Demo • Speed-to-Lead',
    isDemo: true,
    zoneId: 'leadgen',
    position: [-16, 1.8, -20],
    description: 'Fictional Charlotte HVAC demo wired to Supabase, GHL pipeline, SMS/email, and calendar.',
    href: 'https://ridgeline-hvac.pages.dev/',
    external: true,
  },
  {
    id: 'willowbrook-dental',
    name: 'Willowbrook Family Dental (Demo)',
    category: 'Fictional Demo • AI Receptionist',
    isDemo: true,
    zoneId: 'ailab',
    position: [14, 1.8, 23],
    description: 'Fictional Austin dental demo with fixed KB, 911 guardrails, booking, and handoff.',
    href: 'https://willowbrook-dental-d1d.pages.dev/',
    external: true,
  },
  {
    id: 'ridgeline-insights',
    name: 'Ridgeline Ads & Lead Reporting (Demo)',
    category: 'Fictional Demo • Reporting',
    isDemo: true,
    zoneId: 'ads',
    position: [26, 1.8, 4],
    description: 'Fictional CPQL reporting dashboard pairing live demo GA4 with labeled Example data.',
    href: 'https://ridgeline-insights.pages.dev/',
    external: true,
  },
]
