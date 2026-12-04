const DEFAULT_WHATSAPP_DIGITS = '593978692413'

export function getWhatsAppUrl(prefill?: string): string {
  const envRaw = (import.meta.env.VITE_WHATSAPP_NUMBER ?? '').trim()
  const digits = (envRaw || DEFAULT_WHATSAPP_DIGITS).replace(/[^\d]/g, '')
  const text = encodeURIComponent(
    prefill ?? 'Hi Nicolás, I explored your 3D portfolio planet and would like to talk about a project.'
  )
  return `https://wa.me/${digits}?text=${text}`
}
