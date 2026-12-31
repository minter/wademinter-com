import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { listRecords } from '../scripts/list-records.ts'

const originalFetch = globalThis.fetch
afterEach(() => { globalThis.fetch = originalFetch })

test('records are collected across pages', async () => {
  const cursors: (string | null)[] = []
  const pages = [
    { records: [{ uri: 'at://a/1' }, { uri: 'at://a/2' }], cursor: 'two' },
    { records: [{ uri: 'at://a/3' }], cursor: 'three' },
    { records: [] },
  ]
  globalThis.fetch = async input => {
    cursors.push(new URL(String(input)).searchParams.get('cursor'))
    return Response.json(pages.shift())
  }

  const records = await listRecords('did:example', 'example.collection')
  assert.deepEqual(records.map(r => r.uri), ['at://a/1', 'at://a/2', 'at://a/3'])
  assert.deepEqual(cursors, [null, 'two', 'three'])
})

test('a failed page throws instead of returning a partial list', async () => {
  const responses = [
    Response.json({ records: [{ uri: 'at://a/1' }], cursor: 'two' }),
    new Response('unavailable', { status: 503 }),
  ]
  globalThis.fetch = async () => responses.shift()!
  await assert.rejects(listRecords('did:example', 'example.collection'), /503/)
})
