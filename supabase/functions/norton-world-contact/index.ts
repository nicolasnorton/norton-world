// Supabase Edge Function: norton-world-contact
// Fails closed if GHL secrets are missing, creates GHL contact from 3D dock or HTML fallback.

const GHL_BASE = 'https://services.leadconnectorhq.com'
const GHL_VERSION = '2021-07-28'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return jsonResponse({ ok: false, error: 'Method not allowed' }, 405)

  const ghlPit = Deno.env.get('GHL_PIT')?.trim()
  const locationId = Deno.env.get('GHL_LOCATION_ID_WORLD')?.trim()
  if (!ghlPit || !locationId) {
    return jsonResponse({ ok: false, error: 'Service configuration unavailable' }, 500)
  }

  let body: { name?: string; email?: string; company?: string; need?: string; source?: string; honeypot?: string }
  try {
    body = await req.json()
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid payload' }, 400)
  }

  if (body.honeypot && body.honeypot.trim().length > 0) {
    return jsonResponse({ ok: true, ignored: true }, 200)
  }

  if (!body.name?.trim() || !body.email?.trim()) {
    return jsonResponse({ ok: false, error: 'Missing required fields' }, 400)
  }

  const res = await fetch(`${GHL_BASE}/contacts/upsert`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${ghlPit}`,
      Version: GHL_VERSION,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      locationId,
      name: body.name.trim(),
      email: body.email.trim(),
      companyName: body.company?.trim() ?? '',
      source: body.source ?? 'norton_world',
      tags: ['norton-world', body.need?.trim() ?? 'general'],
    }),
  })

  if (!res.ok) {
    return jsonResponse({ ok: false, error: 'Upstream CRM error' }, 502)
  }

  const data = (await res.json()) as { contact?: { id?: string } }
  return jsonResponse({ ok: true, ghl_contact_id: data.contact?.id ?? 'created' })
})
