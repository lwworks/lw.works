import 'server-only'

import { getDb } from '@/lib/db/get-db'
import { user } from '@/lib/db/schema/auth'
import { inArray, sql } from 'drizzle-orm'

/** Lower-cased email → OS member ID, for the given emails. */
export const listMemberIdsByEmail = async (emails: string[]) => {
  const lower = [...new Set(emails.map((email) => email.toLowerCase()))]
  if (lower.length === 0) return new Map<string, string>()
  const rows = await getDb()
    .select({ id: user.id, email: user.email })
    .from(user)
    .where(inArray(sql`lower(${user.email})`, lower))
  return new Map(rows.map((row) => [row.email.toLowerCase(), row.id]))
}
