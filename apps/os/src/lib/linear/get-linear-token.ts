import 'server-only'

import { LinearError } from '@/lib/linear/linear-error'
import { z } from 'zod'

const tokenResponse = z.object({ access_token: z.string().min(1), expires_in: z.number().positive() })

let cached: { value: string; expiresAt: number } | undefined

/**
 * App token of the private Linear OAuth app "lw.works OS" (`client_credentials`, actor `app`, scopes `read,write`).
 * Linear issues it for 30 days; it is kept in memory per server instance and renewed a minute before it expires.
 * `forget` drops it after a 401, so the next call asks for a new one.
 */
export const getLinearToken = async ({ forget }: { forget?: string } = {}) => {
  if (forget && cached?.value === forget) cached = undefined
  if (cached && cached.expiresAt - Date.now() > 60_000) return cached.value

  const clientId = process.env.LINEAR_CLIENT_ID
  const clientSecret = process.env.LINEAR_CLIENT_SECRET
  if (!clientId || !clientSecret) throw new LinearError('LINEAR_CLIENT_ID oder LINEAR_CLIENT_SECRET fehlt.')

  const response = await fetch('https://api.linear.app/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
      scope: 'read,write',
    }),
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(5_000),
  })
  if (!response.ok) throw new LinearError(`Linear lehnt die Anmeldung der App ab (${response.status}).`)
  const parsed = tokenResponse.safeParse(await response.json())
  if (!parsed.success) throw new LinearError('Linear liefert kein gültiges Token.')

  cached = { value: parsed.data.access_token, expiresAt: Date.now() + parsed.data.expires_in * 1000 }
  return cached.value
}
