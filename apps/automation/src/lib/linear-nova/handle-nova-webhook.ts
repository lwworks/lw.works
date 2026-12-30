import { z } from 'zod'

import { verifySignature } from '../linear-agent/verify-signature.js'
import { isNovaEvent } from './is-nova-event.js'

const settings = z.object({
  NOVA_LINEAR_WEBHOOK_SECRET: z.string().trim().min(1),
  NOVA_T3_WEBHOOK_URL: z.string().regex(
    /^https:\/\/relay\.t3\.codes\/v1\/hooks\/[0-9a-f]{16}\/wf-factory-linear\.intake\/[a-zA-Z0-9_-]+$/,
  ),
  NOVA_LINEAR_ISSUE_ID: z.uuid(),
  NOVA_LINEAR_USER_ID: z.uuid(),
  NOVA_LINEAR_APP_USER_ID: z.uuid(),
})

const maxBytes = 1024 * 1024

async function readBody(request: Request) {
  const reader = request.body?.getReader()
  if (!reader) return Buffer.alloc(0)
  let size = 0
  const chunks: Uint8Array[] = []
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) return Buffer.concat(chunks, size)
      size += value.byteLength
      if (size > maxBytes) {
        void reader.cancel().catch(() => {})
        return null
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }
}

export async function handleNovaWebhook(request: Request) {
  const config = settings.safeParse(process.env)
  if (!config.success) return 503

  const signature = request.headers.get('linear-signature')
  if (!signature) return 401
  if (Number(request.headers.get('content-length')) > maxBytes) return 413
  const body = await readBody(request).catch(() => undefined)
  if (body === undefined) return 400
  if (body === null) return 413
  if (!verifySignature(body, signature, config.data.NOVA_LINEAR_WEBHOOK_SECRET)) return 401

  let event: unknown
  try {
    event = JSON.parse(body.toString('utf8'))
  } catch {
    return 400
  }
  const timestamp = z.object({ webhookTimestamp: z.int() }).safeParse(event)
  if (!timestamp.success || Math.abs(Date.now() - timestamp.data.webhookTimestamp) > 60_000) return 401
  if (!isNovaEvent(event, config.data)) return 200

  // T3 journals the raw request, then checks the signature and current Linear state again.
  // Wait for durable acceptance before acknowledging the delivery to Linear.
  try {
    const result = await fetch(config.data.NOVA_T3_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'linear-signature': signature },
      body: new Uint8Array(body),
      redirect: 'error',
      signal: AbortSignal.timeout(3500),
    })
    void result.body?.cancel().catch(() => {})
    return result.status === 202 || result.status === 200 ? 200 : 502
  } catch {
    // Network exceptions can contain the secret hook URL.
    return 503
  }
}
