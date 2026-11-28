import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createSubmitContactHandler,
  createSupabaseSecretKeyFetch,
} from '../netlify/functions/submit-contact.ts'

const validPayload = {
  name: 'Alex Example',
  email: 'alex@example.com',
  enquiryType: 'furniture',
  message: 'I would like to learn about the collection.',
  website: '',
}

function createHarness(overrides = {}) {
  const calls = { rate: 0, inserts: [], emails: [], logs: [] }
  const settings = {
    rateAllowed: true,
    rateCheck: null,
    rateError: null,
    rateThrow: null,
    rateData: undefined,
    rateStatus: undefined,
    insertError: null,
    emailError: null,
    ...overrides,
  }
  const handler = createSubmitContactHandler({
    env: () => ({
      SUPABASE_URL: 'https://project.supabase.co',
      SUPABASE_SECRET_KEY: 'placeholder-test-key-only',
      RESEND_API_KEY: 're_test_only',
      RESEND_FROM_EMAIL: 'Maison Epure <contact@example.test>',
      CONTACT_NOTIFICATION_EMAIL: 'inbox@example.test',
      CONTACT_ALLOWED_ORIGINS: 'https://site.example,http://localhost:8888',
    }),
    supabase: () => ({
      rpc: async (_name, args) => {
        calls.rate += 1
        if (settings.rateThrow) throw settings.rateThrow
        const data = settings.rateCheck
          ? settings.rateCheck(args.p_fingerprint)
          : settings.rateData ?? settings.rateAllowed
        return { data, error: settings.rateError, status: settings.rateStatus }
      },
      from: (table) => ({
        insert: async (record) => {
          calls.inserts.push({ table, record })
          return { error: settings.insertError }
        },
      }),
    }),
    resend: () => ({
      emails: {
        send: async (message) => {
          calls.emails.push(message)
          return { error: settings.emailError }
        },
      },
    }),
    log: (message) => calls.logs.push(message),
  })
  return { handler, calls }
}

function createAtomicRateLimitMock(now = () => 0) {
  const entries = new Map()
  return (fingerprint) => {
    if (typeof fingerprint !== 'string' || !/^[0-9a-f]{64}$/.test(fingerprint)) return false
    const time = now()
    let entry = entries.get(fingerprint)
    if (!entry || entry.windowStartedAt <= time - 15 * 60 * 1000) {
      entry = { windowStartedAt: time, count: 0 }
      entries.set(fingerprint, entry)
    }
    if (entry.count < 11) entry.count += 1
    return entry.count <= 10
  }
}

function request({ method = 'POST', body = validPayload, contentType = 'application/json', origin = 'https://site.example' } = {}) {
  const headers = { origin }
  if (contentType) headers['content-type'] = contentType
  const init = { method, headers }
  if (!['GET', 'HEAD'].includes(method) && body !== undefined) {
    init.body = typeof body === 'string' ? body : JSON.stringify(body)
  }
  return new Request('https://site.example/.netlify/functions/submit-contact', init)
}

const context = { ip: '203.0.113.10' }

test('rejects methods other than POST and OPTIONS', async () => {
  const { handler } = createHarness()
  const response = await handler(request({ method: 'GET' }), context)
  assert.equal(response.status, 405)
  assert.equal(response.headers.get('allow'), 'POST, OPTIONS')
})

test('answers preflight for an allowed origin', async () => {
  const { handler } = createHarness()
  const response = await handler(request({ method: 'OPTIONS', body: undefined }), context)
  assert.equal(response.status, 204)
  assert.equal(response.headers.get('access-control-allow-origin'), 'https://site.example')
})

test('rejects disallowed origins and non-JSON content types', async () => {
  const { handler } = createHarness()
  assert.equal((await handler(request({ origin: 'https://attacker.example' }), context)).status, 403)
  assert.equal((await handler(request({ contentType: 'text/plain' }), context)).status, 415)
})

test('rejects malformed and oversized request bodies', async () => {
  const { handler } = createHarness()
  assert.equal((await handler(request({ body: '{broken json' }), context)).status, 400)
  assert.equal((await handler(request({ body: { ...validPayload, message: 'x'.repeat(9000) } }), context)).status, 413)
})

test('returns field validation errors for invalid submissions', async () => {
  const { handler, calls } = createHarness()
  const response = await handler(request({ body: { ...validPayload, name: ' ', email: 'invalid', enquiryType: 'unknown', message: '' } }), context)
  const result = await response.json()
  assert.equal(response.status, 422)
  assert.ok(result.fields.name)
  assert.ok(result.fields.email)
  assert.ok(result.fields.enquiryType)
  assert.ok(result.fields.message)
  assert.equal(calls.rate, 0)
})

test('silently handles a filled honeypot without database or email work', async () => {
  const { handler, calls } = createHarness()
  const response = await handler(request({ body: { website: 'bot value' } }), context)
  assert.equal(response.status, 202)
  assert.equal(calls.rate, 0)
  assert.equal(calls.inserts.length, 0)
  assert.equal(calls.emails.length, 0)
})

test('rejects a request when the durable rate limit is exhausted', async () => {
  const { handler, calls } = createHarness({ rateAllowed: false })
  const response = await handler(request(), context)
  assert.equal(response.status, 429)
  assert.equal(response.headers.get('retry-after'), '900')
  assert.equal(calls.inserts.length, 0)
})

test('accepts the first 10 requests and rejects request 11 and later in the mock window', async () => {
  const { handler, calls } = createHarness({ rateCheck: createAtomicRateLimitMock() })
  for (let attempt = 1; attempt <= 10; attempt += 1) {
    assert.equal((await handler(request(), context)).status, 201)
  }
  assert.equal((await handler(request(), context)).status, 429)
  assert.equal((await handler(request(), context)).status, 429)
  assert.equal(calls.rate, 12)
  assert.equal(calls.inserts.length, 10)
})

test('a blocked mock attempt does not move the 15-minute window and a later request resets it', async () => {
  let time = 0
  const limiter = createAtomicRateLimitMock(() => time)
  const { handler } = createHarness({ rateCheck: limiter })
  for (let attempt = 1; attempt <= 10; attempt += 1) await handler(request(), context)
  assert.equal((await handler(request(), context)).status, 429)
  time = 14 * 60 * 1000 + 59 * 1000
  assert.equal((await handler(request(), context)).status, 429)
  time = 15 * 60 * 1000
  assert.equal((await handler(request(), context)).status, 201)
})

test('concurrent mock calls for one fingerprint do not exceed 10 accepted requests', async () => {
  const { handler } = createHarness({ rateCheck: createAtomicRateLimitMock() })
  const responses = await Promise.all(
    Array.from({ length: 20 }, () => handler(request(), context)),
  )
  assert.equal(responses.filter((response) => response.status === 201).length, 10)
  assert.equal(responses.filter((response) => response.status === 429).length, 10)
})

test('the Supabase fetch wrapper keeps the API key, strips only its matching Bearer value, and forwards Request and Response', async () => {
  const fakeKey = 'sb_secret_fake_key_for_test_only'
  const request = new Request('https://project.example/rest/v1/rpc/example', {
    method: 'POST',
    headers: {
      apikey: fakeKey,
      Authorization: `Bearer ${fakeKey}`,
      'content-type': 'application/json',
    },
    body: '{"safe":true}',
  })
  const expectedResponse = new Response('ok', { status: 200 })
  let forwardedRequest
  let forwardedInit
  const safeFetch = createSupabaseSecretKeyFetch(fakeKey, async (input, init) => {
    forwardedRequest = input
    forwardedInit = init
    return expectedResponse
  })

  const response = await safeFetch(request)
  const headers = new Headers(forwardedInit.headers)

  assert.equal(forwardedRequest, request)
  assert.equal(headers.get('apikey'), fakeKey)
  assert.equal(headers.has('authorization'), false)
  assert.equal(headers.get('content-type'), 'application/json')
  assert.equal(response, expectedResponse)
  assert.equal(await response.text(), 'ok')
})

test('the Supabase fetch wrapper preserves a different Authorization header', async () => {
  const fakeKey = 'sb_secret_fake_key_for_test_only'
  const alternateAuthorization = 'Bearer separate-session-token'
  let forwardedInit
  const safeFetch = createSupabaseSecretKeyFetch(fakeKey, async (_input, init) => {
    forwardedInit = init
    return new Response(null, { status: 204 })
  })

  await safeFetch('https://project.example/rest/v1/rpc/example', {
    method: 'POST',
    headers: {
      apikey: fakeKey,
      Authorization: alternateAuthorization,
    },
  })

  const headers = new Headers(forwardedInit.headers)
  assert.equal(headers.get('apikey'), fakeKey)
  assert.equal(headers.get('authorization'), alternateAuthorization)
})

test('the rate-limit mock rejects malformed fingerprint values', () => {
  const limiter = createAtomicRateLimitMock()
  assert.equal(limiter(null), false)
  assert.equal(limiter('not-a-hash'), false)
  assert.equal(limiter('A'.repeat(64)), false)
})

test('fails closed when rate limiting is unavailable', async () => {
  const { handler, calls } = createHarness({ rateError: new Error('private database detail') })
  const response = await handler(request(), context)
  assert.equal(response.status, 503)
  assert.equal(calls.inserts.length, 0)
  assert.equal(calls.logs[0].includes('private database detail'), false)
})

test('logs sanitized RPC result diagnostics without request or customer data', async () => {
  const sensitiveMarkers = [
    'DO_NOT_LOG_SECRET_MARKER',
    'customer@example.test',
    '192.0.2.55',
    'Customer message body marker',
    'a'.repeat(64),
  ]
  const { handler, calls } = createHarness({
    rateError: {
      code: 'PGRST202',
      message: `Could not find function in schema cache ${sensitiveMarkers.join(' ')}`,
      status: 404,
      details: sensitiveMarkers.join(' '),
    },
  })
  const response = await handler(request(), context)
  const diagnostic = JSON.parse(calls.logs[0])

  assert.equal(response.status, 503)
  assert.equal(diagnostic.stage, 'rpc-response-error')
  assert.equal(diagnostic.errorName, 'Object')
  assert.equal(diagnostic.code, 'PGRST202')
  assert.equal(diagnostic.httpStatus, 404)
  assert.equal(diagnostic.category, 'rpc_missing')
  for (const marker of sensitiveMarkers) assert.equal(calls.logs[0].includes(marker), false)
})

test('logs class, available statusCode, and a safe category for authorization-shaped RPC errors', async () => {
  const sensitiveMarkers = [
    'private provider detail',
    'customer@example.test',
    'sb_secret_FAKE_MARKER_DO_NOT_LOG',
    'a'.repeat(64),
  ]
  const providerError = Object.assign(new Error(`Unauthorized ${sensitiveMarkers.join(' ')}`), {
    name: 'PostgrestError',
    details: sensitiveMarkers.join(' '),
  })
  const { handler, calls } = createHarness({ rateError: providerError, rateStatus: 403 })
  const response = await handler(request(), context)
  const diagnostic = JSON.parse(calls.logs[0])

  assert.equal(response.status, 503)
  assert.equal(diagnostic.errorName, 'PostgrestError')
  assert.equal(diagnostic.code, null)
  assert.equal(diagnostic.httpStatus, 403)
  assert.equal(diagnostic.category, 'supabase_authorization_failed')
  assert.equal('message' in diagnostic, false)
  for (const marker of sensitiveMarkers) assert.equal(calls.logs[0].includes(marker), false)
})

test('logs safe diagnostics when the RPC throws', async () => {
  const rpcFailure = Object.assign(new Error('Failed to fetch customer@example.test'), { status: 502 })
  const { handler, calls } = createHarness({ rateThrow: rpcFailure })
  const response = await handler(request(), context)
  const diagnostic = JSON.parse(calls.logs[0])

  assert.equal(response.status, 503)
  assert.equal(diagnostic.stage, 'rpc-threw')
  assert.equal(diagnostic.httpStatus, 502)
  assert.equal(diagnostic.errorName, 'Error')
  assert.equal(diagnostic.category, 'rpc_transport_or_timeout')
  assert.equal(calls.logs[0].includes('customer@example.test'), false)
})

test('does not email when database persistence fails', async () => {
  const { handler, calls } = createHarness({ insertError: new Error('private insert detail') })
  const response = await handler(request(), context)
  assert.equal(response.status, 503)
  assert.equal(calls.inserts[0].table, 'contact_enquiries')
  assert.deepEqual(calls.inserts[0].record, {
    name: validPayload.name,
    email: validPayload.email,
    enquiry_type: validPayload.enquiryType,
    message: validPayload.message,
  })
  assert.equal(calls.emails.length, 0)
})

test('keeps a saved enquiry and reports notification failure', async () => {
  const { handler, calls } = createHarness({ emailError: new Error('private resend detail') })
  const response = await handler(request(), context)
  const result = await response.json()
  assert.equal(response.status, 202)
  assert.equal(result.saved, true)
  assert.equal(result.notificationAccepted, false)
  assert.equal(calls.inserts.length, 1)
  assert.equal(calls.emails.length, 1)
})

test('persists and reports success only after the email provider accepts the notification', async () => {
  const { handler, calls } = createHarness()
  const response = await handler(request(), context)
  const result = await response.json()
  assert.equal(response.status, 201)
  assert.equal(result.saved, true)
  assert.equal(result.notificationAccepted, true)
  assert.equal(calls.inserts.length, 1)
  assert.equal(calls.emails[0].replyTo, validPayload.email)
  assert.match(calls.emails[0].text, /I would like to learn about the collection/)
})
