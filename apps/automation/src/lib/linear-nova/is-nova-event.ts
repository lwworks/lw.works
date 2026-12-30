import { z } from 'zod'

const envelope = z.object({
  type: z.enum(['Issue', 'Comment']),
  action: z.enum(['create', 'update']),
  actor: z.object({ type: z.literal('user'), id: z.uuid(), botActor: z.nullish(z.never()) }),
  data: z.record(z.string(), z.unknown()),
  updatedFrom: z.record(z.string(), z.unknown()).nullish(),
})

type Identities = {
  NOVA_LINEAR_USER_ID: string
  NOVA_LINEAR_APP_USER_ID: string
}

export function isNovaEvent(payload: unknown, identities: Identities) {
  const event = envelope.safeParse(payload)
  if (!event.success) return false
  const { type, action, actor, data, updatedFrom } = event.data
  if (!z.uuid().safeParse(data.id).success) return false

  // Removal can come from another human. This path can only withdraw work.
  // Factory verifies the signature and rereads both fields before cancellation.
  const nova = identities.NOVA_LINEAR_APP_USER_ID
  if (type === 'Issue' && action === 'update' && actor.id !== nova && z.uuid().safeParse(data.projectId).success
    && (updatedFrom?.delegateId === nova || updatedFrom?.assigneeId === nova)
    && data.delegateId !== nova && data.assigneeId !== nova) return true

  if (actor.id !== identities.NOVA_LINEAR_USER_ID || data.botActor) return false

  if (type === 'Comment') {
    return action === 'create' && z.uuid().safeParse(data.issueId).success
      && data.userId === actor.id && (data.parentId == null || z.uuid().safeParse(data.parentId).success)
      && typeof data.body === 'string' && data.body.trim().length > 0
      && !/^\s*🤖\s*(Agent|Atlas|Factory|Nova)\s*:/iu.test(data.body)
  }
  return data.delegateId === identities.NOVA_LINEAR_APP_USER_ID
    && data.assigneeId === identities.NOVA_LINEAR_USER_ID && z.uuid().safeParse(data.projectId).success
    && (action === 'create' || Object.hasOwn(updatedFrom ?? {}, 'delegateId')
      || Object.hasOwn(updatedFrom ?? {}, 'stateId'))
}
