import 'server-only'

import { getLinearToken } from '@/lib/linear/get-linear-token'
import { LinearError } from '@/lib/linear/linear-error'
import { z } from 'zod'

const errorsShape = z.object({ errors: z.array(z.object({ message: z.string() })).optional() })

/**
 * One GraphQL request against Linear with the app token, checked against `data`. Retries once with a fresh token on
 * 401. Throws `LinearError` on HTTP errors, GraphQL errors, timeouts (8 s) and unexpected responses.
 */
export const linearGraphql = async <T extends z.ZodType>(query: string, variables: Record<string, unknown>, data: T): Promise<z.infer<T>> => {
  const send = async (token: string) =>
    fetch('https://api.linear.app/graphql', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, variables }),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(8_000),
    })

  let token = await getLinearToken()
  let response: Response
  try {
    response = await send(token)
    if (response.status === 401) {
      token = await getLinearToken({ forget: token })
      response = await send(token)
    }
  } catch (error) {
    throw new LinearError(error instanceof Error && error.name === 'TimeoutError' ? 'Linear antwortet nicht.' : 'Linear ist nicht erreichbar.')
  }

  const body: unknown = await response.json().catch(() => null)
  const errors = errorsShape.safeParse(body).data?.errors
  if (errors?.length) throw new LinearError(`Linear: ${errors.map((error) => error.message).join('; ')}`)
  if (!response.ok) throw new LinearError(`Linear antwortet mit ${response.status}.`)

  const parsed = data.safeParse((body as { data?: unknown } | null)?.data)
  if (!parsed.success) throw new LinearError('Linear liefert eine unerwartete Antwort.')
  return parsed.data
}
