import { createHmac } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'

const MAX_BODY_BYTES = 8 * 1024
const ENQUIRY_TYPES = new Set(['general', 'furniture', 'collaboration', 'other'])

type EnquiryType = 'general' | 'furniture' | 'collaboration' | 'other'

type ContactPayload = {
  name: string
  email: string
  enquiryType: EnquiryType
  message: string
  website?: string
}

type Environment = Record<string, string | undefined>
type FunctionContext = { ip?: string }

type ServerClient = {
  from: (table: string) => {
    insert: (record: Record<string, string>) => Promise<{ error: unknown | null }>
  }
  rpc: (name: string, args: Record<string, unknown>) => Promise<{
    data: unknown
    error: unknown | null
    status?: number
  }>
}

type Mailer = {
  emails: {
    send: (message: {
      from: string
      to: string[]
      replyTo: string
      subject: string
      text: string
    }) => Promise<{ error: unknown | null }>
  }
}

type Dependencies = {
  env: () => Environment
  supabase: (url: string, key: string) => ServerClient
  resend: (key: string) => Mailer
  log: (event: string) => void
}

type ValidationErrors = Partial<Record<'name' | 'email' | 'enquiryType' | 'message', string>>

class PayloadTooLargeError extends Error {}

function jsonResponse(
  status: number,
  body: Record<string, unknown>,
  origin: string,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'access-control-allow-origin': origin,
      'access-control-allow-methods': 'POST, OPTIONS',
      'access-control-allow-headers': 'content-type',
      vary: 'Origin',
      ...extraHeaders,
    },
  })
}

function allowedOrigin(origin: string, configuredOrigins: string | undefined): string | null {
  if (!configuredOrigins) return null
  try {
    const parsedOrigin = new URL(origin)
    if (parsedOrigin.origin !== origin || !['http:', 'https:'].includes(parsedOrigin.protocol)) return null
    const allowed = configuredOrigins.split(',').map((item) => item.trim()).filter(Boolean)
    return allowed.includes(parsedOrigin.origin) ? parsedOrigin.origin : null
  } catch {
    return null
  }
}

async function readLimitedBody(request: Request): Promise<string> {
  const contentLength = Number(request.headers.get('content-length'))
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) throw new PayloadTooLargeError()
  if (!request.body) return ''

  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let totalBytes = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      totalBytes += value.byteLength
      if (totalBytes > MAX_BODY_BYTES) {
        await reader.cancel()
        throw new PayloadTooLargeError()
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }

  const bytes = new Uint8Array(totalBytes)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
}

function validatePayload(value: unknown): { payload?: ContactPayload; errors?: ValidationErrors } {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { errors: { message: 'Invalid request body.' } }
  const fields = value as Record<string, unknown>
  const errors: ValidationErrors = {}

  const name = typeof fields.name === 'string' ? fields.name.trim() : ''
  const email = typeof fields.email === 'string' ? fields.email.trim() : ''
  const enquiryType = typeof fields.enquiryType === 'string' ? fields.enquiryType.trim() : ''
  const message = typeof fields.message === 'string' ? fields.message.trim() : ''
  const website = typeof fields.website === 'string' ? fields.website : ''

  if (!name) errors.name = 'Name is required.'
  else if (name.length > 120) errors.name = 'Name must be 120 characters or fewer.'

  if (!email) errors.email = 'Email is required.'
  else if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid email address.'
  }

  if (!ENQUIRY_TYPES.has(enquiryType)) errors.enquiryType = 'Choose a valid enquiry type.'

  if (!message) errors.message = 'Message is required.'
  else if (message.length > 5000) errors.message = 'Message must be 5,000 characters or fewer.'

  if (Object.keys(errors).length > 0) return { errors }
  return {
    payload: {
      name,
      email,
      enquiryType: enquiryType as EnquiryType,
      message,
      website,
    },
  }
}

function configIsReady(env: Environment): boolean {
  return Boolean(
    env.SUPABASE_URL &&
      env.SUPABASE_SECRET_KEY &&
      env.RESEND_API_KEY &&
      env.RESEND_FROM_EMAIL &&
      env.CONTACT_NOTIFICATION_EMAIL &&
      env.CONTACT_ALLOWED_ORIGINS,
  )
}

export function createSupabaseSecretKeyFetch(
  secretKey: string,
  fetchImplementation: typeof fetch = globalThis.fetch,
): typeof fetch {
  return async (input, init) => {
    const headers = init?.headers !== undefined
      ? new Headers(init.headers)
      : input instanceof Request
        ? new Headers(input.headers)
        : new Headers()

    if (headers.get('authorization') === `Bearer ${secretKey}`) {
      headers.delete('authorization')
    }

    return fetchImplementation(input, { ...init, headers })
  }
}

function rpcDiagnosticCode(error: unknown): string | null {
  if (!error || typeof error !== 'object') return null
  const code = (error as Record<string, unknown>).code
  if (typeof code !== 'string') return null
  return /^(?:[A-Z0-9]{5}|PGRST\d{3})$/.test(code) ? code : null
}

function rpcDiagnosticStatus(error: unknown, responseStatus?: number): number | null {
  const fields = error && typeof error === 'object' ? error as Record<string, unknown> : {}
  const status = responseStatus ?? fields.status ?? fields.statusCode
  return typeof status === 'number' && Number.isInteger(status) && status >= 100 && status <= 599
    ? status
    : null
}

function rpcDiagnosticName(error: unknown): string {
  if (!error || typeof error !== 'object') return 'Unknown'
  const fields = error as Record<string, unknown>
  const candidate = typeof fields.name === 'string'
    ? fields.name
    : Object.getPrototypeOf(error)?.constructor?.name
  return typeof candidate === 'string' && /^[A-Za-z][A-Za-z0-9]{0,39}$/.test(candidate)
    ? candidate
    : 'Unknown'
}

function rpcDiagnosticCategory(error: unknown, responseStatus?: number): string {
  const fields = error && typeof error === 'object' ? error as Record<string, unknown> : {}
  const rawMessage = typeof fields.message === 'string'
    ? fields.message
    : error instanceof Error
      ? error.message
      : ''
  const normalized = rawMessage.toLowerCase()
  const code = rpcDiagnosticCode(error)

  if (code === 'PGRST202' || code === '42883' || /schema cache|could not find.{0,40}function/.test(normalized)) {
    return 'rpc_missing'
  }
  if (code === '42501' || /permission denied|insufficient privilege|not authorized/.test(normalized)) {
    return 'rpc_permission_denied'
  }
  if (rpcDiagnosticStatus(error, responseStatus) === 401 || rpcDiagnosticStatus(error, responseStatus) === 403 || /invalid api key|unauthorized|forbidden/.test(normalized)) {
    return 'supabase_authorization_failed'
  }
  if (/timeout|timed out|failed to fetch|network|connection refused/.test(normalized)) {
    return 'rpc_transport_or_timeout'
  }
  if (/invalid.{0,40}(parameter|argument)|missing.{0,40}(parameter|argument)/.test(normalized)) {
    return 'rpc_arguments_rejected'
  }
  return rawMessage ? 'rpc_unclassified' : 'rpc_no_error_details'
}

function rpcDiagnosticLog(stage: string, error: unknown, responseStatus?: number): string {
  return JSON.stringify({
    event: 'Contact rate limiter request failed.',
    stage,
    errorName: rpcDiagnosticName(error),
    code: rpcDiagnosticCode(error),
    category: rpcDiagnosticCategory(error, responseStatus),
    httpStatus: rpcDiagnosticStatus(error, responseStatus),
  })
}

export function createSubmitContactHandler(dependencies: Dependencies) {
  return async (request: Request, context: FunctionContext): Promise<Response> => {
    const env = dependencies.env()
    const requestOrigin = request.headers.get('origin')
    const origin = requestOrigin ? allowedOrigin(requestOrigin, env.CONTACT_ALLOWED_ORIGINS) : null

    if (!origin) return new Response(null, { status: 403, headers: { 'cache-control': 'no-store' } })
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'access-control-allow-origin': origin,
          'access-control-allow-methods': 'POST, OPTIONS',
          'access-control-allow-headers': 'content-type',
          'access-control-max-age': '600',
          'cache-control': 'no-store',
          vary: 'Origin',
        },
      })
    }
    if (!configIsReady(env)) {
      return jsonResponse(503, { error: 'Contact service is not configured.' }, origin)
    }
    if (request.method !== 'POST') return jsonResponse(405, { error: 'Method not allowed.' }, origin, { allow: 'POST, OPTIONS' })

    const contentType = request.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase()
    if (contentType !== 'application/json') return jsonResponse(415, { error: 'Content-Type must be application/json.' }, origin)

    let parsed: unknown
    try {
      const body = await readLimitedBody(request)
      parsed = JSON.parse(body)
    } catch (error) {
      if (error instanceof PayloadTooLargeError) return jsonResponse(413, { error: 'Request body is too large.' }, origin)
      return jsonResponse(400, { error: 'Request body must contain valid JSON.' }, origin)
    }

    if (
      parsed &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed) &&
      typeof (parsed as Record<string, unknown>).website === 'string' &&
      ((parsed as Record<string, unknown>).website as string).trim()
    ) {
      return jsonResponse(202, { ok: true, message: 'Submission received.' }, origin)
    }

    const { payload, errors } = validatePayload(parsed)
    if (errors || !payload) return jsonResponse(422, { error: 'Please correct the submitted fields.', fields: errors }, origin)

    if (!context.ip) {
      dependencies.log('Contact rate limiting unavailable: Netlify did not provide a client IP.')
      return jsonResponse(503, { error: 'Contact service is temporarily unavailable.' }, origin)
    }

    const supabase = dependencies.supabase(env.SUPABASE_URL!, env.SUPABASE_SECRET_KEY!)
    const fingerprint = createHmac('sha256', env.SUPABASE_SECRET_KEY!)
      .update(context.ip)
      .digest('hex')

    try {
      const limit = await supabase.rpc('consume_contact_submission_limit', { p_fingerprint: fingerprint })
      if (limit.error || typeof limit.data !== 'boolean') {
        dependencies.log(rpcDiagnosticLog(
          limit.error ? 'rpc-response-error' : 'rpc-invalid-response',
          limit.error,
          limit.status,
        ))
        return jsonResponse(503, { error: 'Contact service is temporarily unavailable.' }, origin)
      }
      if (!limit.data) {
        return jsonResponse(429, { error: 'Too many enquiries. Please try again later.' }, origin, { 'retry-after': '900' })
      }
    } catch (error) {
      dependencies.log(rpcDiagnosticLog('rpc-threw', error))
      return jsonResponse(503, { error: 'Contact service is temporarily unavailable.' }, origin)
    }

    try {
      const { error } = await supabase.from('contact_enquiries').insert({
        name: payload.name,
        email: payload.email,
        enquiry_type: payload.enquiryType,
        message: payload.message,
      })
      if (error) {
        dependencies.log('Contact enquiry database insert failed.')
        return jsonResponse(503, { error: 'Your enquiry could not be saved. Please try again later.' }, origin)
      }
    } catch {
      dependencies.log('Contact enquiry database insert failed.')
      return jsonResponse(503, { error: 'Your enquiry could not be saved. Please try again later.' }, origin)
    }

    try {
      const mailer = dependencies.resend(env.RESEND_API_KEY!)
      const { error } = await mailer.emails.send({
        from: env.RESEND_FROM_EMAIL!,
        to: [env.CONTACT_NOTIFICATION_EMAIL!],
        replyTo: payload.email,
        subject: `Maison Épure enquiry: ${payload.enquiryType}`,
        text: [
          `Name: ${payload.name}`,
          `Email: ${payload.email}`,
          `Enquiry type: ${payload.enquiryType}`,
          '',
          'Message:',
          payload.message,
        ].join('\n'),
      })
      if (error) {
        dependencies.log('Contact notification was not accepted by Resend.')
        return jsonResponse(202, {
          ok: true,
          saved: true,
          notificationAccepted: false,
          message: 'Your enquiry was saved, but the notification could not be sent.',
        }, origin)
      }
    } catch {
      dependencies.log('Contact notification was not accepted by Resend.')
      return jsonResponse(202, {
        ok: true,
        saved: true,
        notificationAccepted: false,
        message: 'Your enquiry was saved, but the notification could not be sent.',
      }, origin)
    }

    return jsonResponse(201, {
      ok: true,
      saved: true,
      notificationAccepted: true,
      message: 'Your enquiry was saved and the notification was accepted.',
    }, origin)
  }
}

const handler = createSubmitContactHandler({
  env: () => process.env,
  supabase: (url, key) => createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: { fetch: createSupabaseSecretKeyFetch(key) },
  }) as unknown as ServerClient,
  resend: (key) => new Resend(key) as unknown as Mailer,
  log: (message) => console.error(message),
})

export default handler
