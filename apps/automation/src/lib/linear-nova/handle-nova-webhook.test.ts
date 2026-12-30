import { createHmac, randomUUID } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import app from '../../index.js'

const secret = randomUUID()
const target = 'https://relay.t3.codes/v1/hooks/0000000000000000/wf-factory-linear.intake/test'
const issueId = randomUUID()
const userId = randomUUID()
const delegateId = randomUUID()
const actor = { type: 'user', id: userId }
const comment = { id: randomUUID(), userId, issueId, parentId: randomUUID(), body: 'Zurück' }
const issue = { id: issueId, delegateId, assigneeId: userId, projectId: randomUUID(), stateId: randomUUID() }
const forward = vi.fn<typeof fetch>()

function send(changes = {}, extra = '', key: string = secret) {
  const body = JSON.stringify({
    type: 'Comment', action: 'create', actor, data: comment, webhookTimestamp: Date.now(), ...changes,
  }, null, 2)
  const signature = createHmac('sha256', key).update(body).digest('hex')
  return app.request('/linear/nova', {
    method: 'POST',
    headers: { 'linear-signature': signature, 'x-untrusted': 'drop' },
    body: body + extra,
  })
}

describe('Nova relay', () => {
  beforeEach(() => {
    vi.stubEnv('NOVA_LINEAR_WEBHOOK_SECRET', secret)
    vi.stubEnv('NOVA_T3_WEBHOOK_URL', target)
    vi.stubEnv('NOVA_LINEAR_USER_ID', userId)
    vi.stubEnv('NOVA_LINEAR_APP_USER_ID', delegateId)
    vi.stubGlobal('fetch', forward.mockReset().mockResolvedValue(new Response(null, { status: 202 })))
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('passes through signed bytes and acknowledges accepted deliveries', async () => {
    for (const changes of [
      {}, { type: 'Issue', data: issue },
      { type: 'Issue', action: 'update', data: issue, updatedFrom: { stateId: 'old' } },
      { type: 'Issue', action: 'update', data: issue, updatedFrom: { delegateId: null } },
    ]) {
      expect((await send(changes)).status).toBe(200)
    }
    expect(forward).toHaveBeenCalledTimes(4)
    for (const [url, init] of forward.mock.calls) {
      expect(url).toBe(target)
      expect(init?.redirect).toBe('error')
      const signature = createHmac('sha256', secret).update(init?.body as Uint8Array).digest('hex')
      expect(init?.headers).toEqual({ 'content-type': 'application/json', 'linear-signature': signature })
    }
  })

  it('forwards removal of Nova in either role but ignores unrelated or retained assignments', async () => {
    const event = { type: 'Issue', action: 'update', actor: { ...actor, id: randomUUID() } }
    const removed = { ...issue, delegateId: null }
    for (const updatedFrom of [{ delegateId }, { assigneeId: delegateId }]) {
      await send({ ...event, data: removed, updatedFrom })
    }
    expect(forward).toHaveBeenCalledTimes(2)
    for (const changes of [
      { data: issue },
      { data: { ...removed, assigneeId: delegateId } },
      { updatedFrom: { delegateId: randomUUID() } },
      { action: 'create' },
      { data: { ...removed, projectId: null } },
      { actor: { ...actor, type: 'integration' } },
      { actor: { ...actor, id: delegateId } },
    ]) {
      await send({ ...event, data: removed, updatedFrom: { delegateId }, ...changes })
    }
    expect(forward).toHaveBeenCalledTimes(2)
  })

  it('forwards a new issue delegated at creation and direct replies regardless of pilot selection', async () => {
    vi.stubEnv('NOVA_LINEAR_ISSUE_ID', issueId)
    const id = randomUUID()
    await send({ type: 'Issue', action: 'create', data: { ...issue, id } })
    await send({ data: { ...comment, issueId: id } })
    expect(forward).toHaveBeenCalledTimes(2)
  })

  it('forwards standalone feedback with a missing or null parent as well as replies', async () => {
    for (const parentId of [undefined, null, randomUUID()]) {
      await send({ data: { ...comment, parentId } })
    }
    expect(forward).toHaveBeenCalledTimes(3)
  })

  it('stops reading an oversized stream even without a content length', async () => {
    const cancel = vi.fn()
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(1024 * 1024))
        controller.enqueue(new Uint8Array(1))
      },
      cancel,
    })
    const request = new Request('http://localhost/linear/nova', {
      method: 'POST', headers: { 'linear-signature': '0'.repeat(64) }, body, duplex: 'half',
    } as RequestInit)
    expect((await app.request(request)).status).toBe(413)
    expect(cancel).toHaveBeenCalledOnce()
    expect(forward).not.toHaveBeenCalled()
  })

  it('releases upstream bodies without changing delivery status', async () => {
    for (const status of [200, 202, 429]) {
      const cancel = vi.fn()
      forward.mockResolvedValueOnce(new Response(new ReadableStream({ cancel }), { status }))
      expect((await send()).status).toBe(status === 429 ? 502 : 200)
      expect(cancel).toHaveBeenCalledOnce()
    }
  })

  it('rejects tampering, stale requests and signatures from Atlas', async () => {
    vi.stubEnv('LINEAR_WEBHOOK_SECRET', 'atlas')
    expect((await send({}, ' ')).status).toBe(401)
    expect((await send({}, '', 'atlas')).status).toBe(401)
    expect((await send({ webhookTimestamp: Date.now() - 65000 })).status).toBe(401)
    expect((await send({ webhookTimestamp: Date.now() + 65000 })).status).toBe(401)
    expect((await app.request('/linear/nova', { method: 'POST' })).status).toBe(401)
    expect(forward).not.toHaveBeenCalled()
  })

  it('keeps unrelated team events, app echoes, edits and invalid comments out of T3', async () => {
    for (const changes of [
      { type: 'AgentSessionEvent' }, { actor: { ...actor, id: delegateId } },
      { actor: { ...actor, type: 'integration' } }, { action: 'update' },
      { data: { ...comment, parentId: 'invalid' } }, { data: { ...comment, body: '  ' } },
      { data: { ...comment, body: '🤖 Factory: echo' } }, { data: { ...comment, issueId: null } },
      { data: { ...comment, userId: randomUUID() } }, { data: { ...comment, botActor: 'agent' } },
      { type: 'Issue', data: { ...issue, delegateId: null } },
      { type: 'Issue', data: { ...issue, assigneeId: randomUUID() } },
      { type: 'Issue', data: { ...issue, projectId: null } },
      { actor: { ...actor, botActor: {} } },
      { type: 'Issue', action: 'update', data: issue, updatedFrom: { title: 'old' } },
    ]) {
      expect((await send(changes)).status).toBe(200)
    }
    expect(forward).not.toHaveBeenCalled()
  })

  it('fails closed without configuration and rejects other destinations', async () => {
    vi.stubEnv('NOVA_T3_WEBHOOK_URL', 'https://example.org/hook')
    expect((await send()).status).toBe(503)
    vi.stubEnv('NOVA_T3_WEBHOOK_URL', target)
    vi.stubEnv('NOVA_LINEAR_WEBHOOK_SECRET', '')
    expect((await send()).status).toBe(503)
    expect(forward).not.toHaveBeenCalled()
  })

  it('returns a retryable failure if T3 does not accept the event', async () => {
    forward.mockResolvedValueOnce(new Response(null, { status: 429 }))
    expect((await send()).status).toBe(502)
    forward.mockRejectedValueOnce(new Error('offline'))
    expect((await send()).status).toBe(503)
  })
})
