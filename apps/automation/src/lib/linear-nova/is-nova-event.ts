import { z } from 'zod'

const envelope = z.object({
  type: z.enum(['Issue', 'Comment']),
  action: z.enum(['create', 'update']),
  actor: z.object({ type: z.literal('user'), id: z.string() }),
  data: z.record(z.string(), z.unknown()),
  updatedFrom: z.record(z.string(), z.unknown()).nullish(),
})

type Pilot = {
  NOVA_LINEAR_USER_ID: string
  NOVA_LINEAR_APP_USER_ID: string
  NOVA_LINEAR_ISSUE_ID: string
}

export function isNovaEvent(payload: unknown, pilot: Pilot) {
  const event = envelope.safeParse(payload)
  if (!event.success) return false
  const { type, action, actor, data, updatedFrom } = event.data
  if (actor.id !== pilot.NOVA_LINEAR_USER_ID || data.botActor || !data.id) return false

  if (type === 'Comment') {
    return action === 'create' && data.issueId === pilot.NOVA_LINEAR_ISSUE_ID
      && data.userId === actor.id && typeof data.parentId === 'string' && data.parentId.length > 0
  }
  return data.id === pilot.NOVA_LINEAR_ISSUE_ID && data.delegateId === pilot.NOVA_LINEAR_APP_USER_ID
    && (action === 'create' || Object.hasOwn(updatedFrom ?? {}, 'delegateId')
      || Object.hasOwn(updatedFrom ?? {}, 'stateId'))
}
