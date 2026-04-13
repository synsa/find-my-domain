/**
 * WhoisJSON domain availability API.
 * @see https://whoisjson.com/documentation
 */

const DEFAULT_RELATIVE_BASE = '/api/whoisjson'

export type DomainAvailabilityResponse = {
  domain: string
  available: boolean
}

function apiBase(): string {
  const direct = import.meta.env.VITE_WHOISJSON_API_BASE
  if (direct && direct.length > 0) {
    return direct.replace(/\/$/, '')
  }
  return DEFAULT_RELATIVE_BASE
}

function authHeaders(): HeadersInit {
  const base = apiBase()
  const token = import.meta.env.VITE_WHOISJSON_TOKEN
  if (token && base.startsWith('http')) {
    return { Authorization: `TOKEN=${token}` }
  }
  return {}
}

export async function checkDomainAvailability(
  domain: string
): Promise<{
  data: DomainAvailabilityResponse
  remainingRequests: string | null
}> {
  const base = apiBase()
  const url = `${base}/domain-availability?domain=${encodeURIComponent(domain)}`
  const res = await fetch(url, { headers: authHeaders() })

  const remainingRequests = res.headers.get('Remaining-Requests')

  if (!res.ok) {
    let detail = res.statusText
    try {
      const errBody = await res.json()
      if (errBody && typeof errBody === 'object' && 'message' in errBody) {
        detail = String((errBody as { message: unknown }).message)
      }
    } catch {
      /* use statusText */
    }
    throw new Error(detail || `Request failed (${res.status})`)
  }

  const data = (await res.json()) as DomainAvailabilityResponse
  return { data, remainingRequests }
}
