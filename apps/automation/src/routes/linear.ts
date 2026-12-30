import { waitUntil } from '@vercel/functions'
import { Hono } from 'hono'

import { handleWebhook } from '../lib/linear-agent/handle-webhook.js'
import { handleNovaWebhook } from '../lib/linear-nova/handle-nova-webhook.js'

export const linear = new Hono()

linear.post('/agent', async (c) => {
  const status = await handleWebhook(c.req.raw, (work) => waitUntil(work()))
  return new Response(null, { status })
})

linear.post('/nova', async (c) => {
  const status = await handleNovaWebhook(c.req.raw)
  return new Response(null, { status })
})
