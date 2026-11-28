# Netlify contact function

The public endpoint is `/.netlify/functions/submit-contact`. The frontend form is intentionally not connected in this phase.

## Request and response

Send `POST` with `Content-Type: application/json` from an origin listed in `CONTACT_ALLOWED_ORIGINS`:

```json
{
  "name": "Customer Name",
  "email": "customer@example.com",
  "enquiryType": "furniture",
  "message": "Customer enquiry",
  "website": ""
}
```

`enquiryType` must be `general`, `furniture`, `collaboration`, or `other`. `website` is a honeypot; a non-empty value receives a neutral acknowledgement and causes no database or email work.

Success is HTTP 201 with `saved: true` and `notificationAccepted: true` after both Supabase persistence and Resend acceptance. If the database insert succeeds but Resend returns an error, the function returns HTTP 202 with `saved: true`, `notificationAccepted: false`, and a message stating that the notification failed. Database failures return a generic service error; raw provider errors and enquiry contents are not logged or returned.

## Server environment

Configure these values in Netlify's function environment. For local function development, put local values in the project `.env` file (ignored by Git), based on `.env.example`.

| Variable | Purpose |
| --- | --- |
| `SUPABASE_URL` | Supabase project URL. |
| `SUPABASE_SECRET_KEY` | Server-only `sb_secret_...` key used by this function. Do not use a `VITE_` prefix or expose it to the browser. |
| `RESEND_API_KEY` | Server-only Resend API key. |
| `RESEND_FROM_EMAIL` | Sender identity on a domain verified with Resend. |
| `CONTACT_NOTIFICATION_EMAIL` | Internal destination for enquiry notifications. |
| `CONTACT_ALLOWED_ORIGINS` | Comma-separated exact origins, such as the local Netlify Dev origin and the real production origin. Replace placeholders with the actual site origins. |

The Supabase client is created only inside the function with session persistence and refresh disabled. It inserts only `name`, `email`, `enquiry_type`, and `message`; database defaults populate status and timestamps. The secret key uses Supabase's current server-side key convention. Supabase documents that `sb_secret_...` keys replace the legacy service-role key and bypass RLS, so they must only be used on a trusted server: [Supabase API key guidance](https://supabase.com/docs/guides/getting-started/api-keys).

## Persistent rate limiting

The function allows 10 valid, non-honeypot submissions per Netlify client IP per fixed 15-minute window. It calls the atomic `consume_contact_submission_limit` Postgres function so parallel Netlify instances share the same limit. The IP is HMAC-SHA256 hashed with the server secret before it reaches Supabase; raw IP addresses are not stored. The RPC opportunistically removes entries whose last accepted attempt is older than one day. Blocked attempts do not refresh that cleanup timestamp. There is no scheduled cleanup job: with no later valid submissions, expired rows remain until the next RPC call. This is acceptable for the expected low-volume contact form, but long idle periods or many distinct visitor IPs can leave stale rows until cleanup resumes. If volume grows, review a database-native retention strategy. If the rate-limit RPC is unavailable, the endpoint fails closed with HTTP 503.

Apply the B02 enquiry migration first, then `supabase/migrations/202611270002_contact_submission_rate_limit.sql` using the documented Supabase CLI workflow. Verify the rate-limit table has RLS enabled, no grants to browser roles, and the RPC can execute only as `service_role`:

If migration `202611270002` may already be applied, apply `supabase/migrations/202611270003_fix_contact_submission_rate_limit_rpc.sql` after it. The follow-up uses `CREATE OR REPLACE FUNCTION`, preserves the table and rows, and reasserts the intended execute grants. Do not edit history as a substitute for applying that follow-up to a database where the earlier version is recorded.

```sql
select c.relrowsecurity
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname = 'contact_submission_rate_limits';

select grantee, privilege_type
from information_schema.table_privileges
where table_schema = 'public'
  and table_name = 'contact_submission_rate_limits'
order by grantee, privilege_type;

select grantee, privilege_type
from information_schema.routine_privileges
where routine_schema = 'public'
  and routine_name = 'consume_contact_submission_limit'
order by grantee, privilege_type;
```

To test the database rate limit without leaving test data, use a transaction as a database administrator. Expect calls 1-10 to return `true` and call 11 to return `false`:

```sql
begin;
set local role service_role;

with recursive attempts(attempt, allowed) as (
  select 1, public.consume_contact_submission_limit(repeat('a', 64))
  union all
  select attempt + 1,
         public.consume_contact_submission_limit(repeat('a', 64))
  from attempts
  where attempt < 11
)
select attempt, allowed
from attempts
order by attempt;

rollback;
```

The SQL assertions are in `supabase/tests/contact_submission_rate_limit.sql`; run them only against a disposable/local Supabase database after migrations 001-003. JavaScript concurrency tests use a mocked atomic limiter and do not replace a multi-session PostgreSQL concurrency test. PostgreSQL documents `INSERT ... ON CONFLICT DO UPDATE` as an atomic insert-or-update under concurrency: [PostgreSQL `INSERT`](https://www.postgresql.org/docs/19/sql-insert.html).

## Netlify configuration and local testing

`netlify.toml` sets `npm run build`, `dist`, and `netlify/functions`. If the Git repository root is the parent folder containing this app, set Netlify's **Base directory** to `fullstack-starter`; if the repository root is already this app, leave Base directory empty. Keep the functions directory outside `dist`.

Install the Netlify CLI if it is not already available, then run `netlify dev` from the app directory. Netlify Dev proxies the Vite frontend and serves functions at `/.netlify/functions/...`. Plain `npm run dev` starts only Vite and does not serve this function. Netlify documents TypeScript Fetchable Functions as `Request`/`Response` handlers and the default `netlify/functions` location: [Functions guide](https://docs.netlify.com/build/functions/get-started/) and [configuration](https://docs.netlify.com/build/functions/configuration/).

The endpoint is not wired to the existing React contact form yet. Test it manually through Netlify Dev with a configured test Supabase project and Resend sender/recipient before a later frontend integration phase. Never use real customer details for smoke tests.
