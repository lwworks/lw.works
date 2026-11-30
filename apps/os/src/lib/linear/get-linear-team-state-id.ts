import 'server-only'

import type { LinearStateType } from '@/lib/db/schema/tasks'
import { getLinearTaskTeamId } from '@/lib/linear/get-linear-task-team-id'
import { LinearError } from '@/lib/linear/linear-error'
import { linearGraphql } from '@/lib/linear/linear-graphql'
import { z } from 'zod'

const stateShape = z.object({ id: z.string(), type: z.string(), position: z.number() })
let cached: { states: z.infer<typeof stateShape>[]; at: number } | undefined
const TTL_MS = 10 * 60_000

/**
 * ID of the first workflow state of `type` (lowest position) in the task team, e.g. `unstarted` → "Todo",
 * `completed` → "Done". Looked up by type rather than name, so renaming states in Linear doesn't break it.
 */
export const getLinearTeamStateId = async (type: Extract<LinearStateType, 'unstarted' | 'completed'>) => {
  if (!cached || Date.now() - cached.at > TTL_MS) {
    const data = await linearGraphql(
      'query($teamId: String!) { team(id: $teamId) { states { nodes { id type position } } } }',
      { teamId: getLinearTaskTeamId() },
      z.object({ team: z.object({ states: z.object({ nodes: z.array(stateShape) }) }) }),
    )
    cached = { states: data.team.states.nodes, at: Date.now() }
  }
  const state = cached.states.filter((item) => item.type === type).sort((a, b) => a.position - b.position)[0]
  if (!state) throw new LinearError(`Das Linear-Team hat keinen Status vom Typ „${type}“.`)
  return state.id
}
