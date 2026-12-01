export interface WorldContactPayload {
  name: string
  email: string
  company: string
  need: string
  source: 'norton_world' | 'norton_world_html'
  honeypot?: string
}

export interface WorldContactResponse {
  ok: boolean
  mode: 'mock' | 'live'
  ghl_contact_id?: string
  error?: string
}

export function isMockModeEnabled(): boolean {
  const url = (import.meta.env.VITE_SUPABASE_URL ?? '').trim()
  const key = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim()
  const forceMock = (import.meta.env.VITE_DEMO_MOCK_MODE ?? '').trim().toLowerCase() === 'true'
  return forceMock || !url || !key
}

export async function submitWorldContact(
  payload: WorldContactPayload
): Promise<WorldContactResponse> {
  if (isMockModeEnabled()) {
    await new Promise((r) => setTimeout(r, 320))
    return {
      ok: true,
      mode: 'mock',
      ghl_contact_id: 'demo_cnt_world_01 (example data)',
    }
  }

  const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, '')
  const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim()

  try {
    const res = await fetch(`${supabaseUrl}/functions/v1/norton-world-contact`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
      },
      body: JSON.stringify(payload),
    })

    if (!res.ok) {
      return { ok: false, mode: 'live', error: 'Unable to submit contact request.' }
    }
    const data = (await res.json()) as Partial<WorldContactResponse>
    return {
      ok: Boolean(data.ok),
      mode: 'live',
      ghl_contact_id: data.ghl_contact_id,
      error: data.error,
    }
  } catch {
    return { ok: false, mode: 'live', error: 'Network error submitting request.' }
  }
}
