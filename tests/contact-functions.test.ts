import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import Module from 'node:module'
import { afterEach, beforeEach, test } from 'node:test'

// The functions' own dependencies are installed at deploy time, so stub them here.
const sent: Record<string, string>[] = []
class FakeMailgun {
  client() {
    return { messages: { create: async (_domain: string, message: Record<string, string>) => { sent.push(message) } } }
  }
}
const loader = Module as unknown as { _load: (request: string, ...rest: unknown[]) => unknown }
const originalLoad = loader._load
loader._load = (request, ...rest) => {
  if (request === 'mailgun.js') return FakeMailgun
  if (request === 'form-data') return class {}
  return originalLoad(request, ...rest)
}

const require = createRequire(import.meta.url)
const originalFetch = globalThis.fetch
const message = { name: 'Pat', email: 'pat@example.com', message: 'Hello' }

let turnstilePasses = true
beforeEach(() => {
  sent.length = 0
  turnstilePasses = true
  globalThis.fetch = async () => Response.json({ success: turnstilePasses })
})
afterEach(() => { globalThis.fetch = originalFetch })

for (const name of ['contact', 'watchparty-contact']) {
  const { main } = require(`../functions/packages/site/${name}/index.js`)

  test(`${name}: a missing Turnstile token is reported, not shown as sent`, async () => {
    const response = await main({ ...message })
    assert.equal(response.statusCode, 403)
    assert.match(response.body, /not sent/)
    assert.equal(sent.length, 0)
  })

  test(`${name}: a rejected Turnstile token is reported`, async () => {
    turnstilePasses = false
    const response = await main({ ...message, 'cf-turnstile-response': 'token' })
    assert.equal(response.statusCode, 403)
    assert.equal(sent.length, 0)
  })

  test(`${name}: a verified message is sent and redirects to the thanks page`, async () => {
    const response = await main({ ...message, 'cf-turnstile-response': 'token' })
    assert.equal(response.statusCode, 302)
    assert.match(response.headers.location, /\/thanks$/)
    assert.equal(sent.length, 1)
  })

  test(`${name}: the honeypot still redirects without sending`, async () => {
    const response = await main({ ...message, _gotcha: 'bot' })
    assert.equal(response.statusCode, 302)
    assert.equal(sent.length, 0)
  })
}
