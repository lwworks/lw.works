import 'server-only'

import { LinearError } from '@/lib/linear/linear-error'
import { linearGraphql } from '@/lib/linear/linear-graphql'
import { z } from 'zod'

/** Attaches a link (e.g. the contact in the OS) to an issue; it shows up under "Links" in Linear. */
export const createLinearAttachment = async (input: { issueId: string; url: string; title: string; subtitle: string }) => {
  const data = await linearGraphql(
    'mutation($input: AttachmentCreateInput!) { attachmentCreate(input: $input) { success } }',
    { input },
    z.object({ attachmentCreate: z.object({ success: z.boolean() }) }),
  )
  if (!data.attachmentCreate.success) throw new LinearError('Linear hat den Link nicht angehängt.')
}
