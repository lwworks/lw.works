import 'server-only'

import { linearGraphql } from '@/lib/linear/linear-graphql'
import { z } from 'zod'

const ids = new Map<string, { id: string | null; at: number }>()
const TTL_MS = 10 * 60_000

/** ID of the active Linear user with this email, or null when there is none. Cached for 10 minutes. */
export const getLinearUserIdByEmail = async (email: string) => {
  const key = email.toLowerCase()
  const hit = ids.get(key)
  if (hit && Date.now() - hit.at < TTL_MS) return hit.id

  const data = await linearGraphql(
    'query($email: String!) { users(filter: { email: { eqIgnoreCase: $email }, active: { eq: true } }, first: 1) { nodes { id } } }',
    { email: key },
    z.object({ users: z.object({ nodes: z.array(z.object({ id: z.string() })) }) }),
  )
  const id = data.users.nodes[0]?.id ?? null
  ids.set(key, { id, at: Date.now() })
  return id
}
