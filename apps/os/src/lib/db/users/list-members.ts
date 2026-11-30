import 'server-only'

import { getDb } from '@/lib/db/get-db'
import { user } from '@/lib/db/schema/auth'
import { asc } from 'drizzle-orm'

export type Member = { id: string; name: string; email: string; image: string | null }

/** Every OS member (everyone with an account), by name. Only for server code: the emails don't go to the client. */
export const listMembers = async (): Promise<Member[]> =>
  getDb().select({ id: user.id, name: user.name, email: user.email, image: user.image }).from(user).orderBy(asc(user.name))
