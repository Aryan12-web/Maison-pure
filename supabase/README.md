# Supabase setup for Maison Epure

This guide covers the Supabase database, access policies, and administrator setup. Phase B03 adds a Netlify contact function; the React form remains unconnected and no admin pages are included.

## 1. Create a Supabase project

Create a project in the [Supabase dashboard](https://supabase.com/dashboard). Keep project and database credentials in a password manager. Find the project URL in **Project Settings > API** or the project's Connect dialog.

The browser will eventually need the project URL and a **publishable key**. A Netlify Function will need the URL and a **secret key**. Current Supabase projects support `sb_publishable_...` and `sb_secret_...` keys. A publishable key is intended for browser use with RLS. A secret key is privileged and must remain server-side. Never put a secret key in a `VITE_` variable, frontend source, or committed file. See [Supabase API key guidance](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys) and [RLS guidance](https://supabase.com/docs/guides/database/postgres/row-level-security).

If a project only exposes legacy keys, use its anon key as the browser publishable value and keep its service-role key server-side until the project supports the new key format. The service-role key bypasses RLS and must never be exposed to the browser.

## 2. Configure local environment variables

Copy the project-root `.env.example` to `.env` and replace placeholders locally. `.env` is ignored by Git. Browser variables should contain only the project URL and publishable key. Only the Netlify Function environment may contain the Supabase secret key and Resend API key.

The existing `server/.env` variables belong to the separate Express/MongoDB server. Do not put Supabase or Resend secrets in frontend `VITE_` variables or add them to that server as part of this phase.

Configure function values in the Netlify site's environment settings. See [the contact function guide](../netlify/README.md) for the exact variables and origin configuration. `RESEND_FROM_EMAIL` must use a sender address on a domain verified with Resend.

## 3. Apply the versioned migration

Apply the migrations in order, including `supabase/migrations/202611270001_create_contact_enquiries.sql` and `supabase/migrations/202611270002_contact_submission_rate_limit.sql`.

Use the Supabase CLI as the migration source of truth:

1. Install the Supabase CLI using its [supported installation method](https://supabase.com/docs/guides/cli).
2. Initialize local CLI configuration once with `supabase init`. Preserve this migration file if the CLI asks about existing files.
3. Sign in with `supabase login` and link the project with `supabase link --project-ref <project-ref>`.
4. Apply committed migrations with `supabase db push --remote`.
5. Check migration history with `supabase migration list`.

Do not make untracked schema edits directly in the remote SQL Editor after adopting migrations. Dashboard edits bypass migration history and can make later pushes fail; bring any emergency dashboard change back into migration history. See [Deploy database migrations](https://supabase.com/docs/guides/deployment/database-migrations).

## 4. Verify schema, grants, and RLS

After applying the migration, run these read-only checks in the Supabase SQL Editor:

```sql
select c.relrowsecurity as rls_enabled
from pg_class as c
join pg_namespace as n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname = 'contact_enquiries';

select policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename = 'contact_enquiries'
order by policyname;

select grantee, privilege_type, column_name
from information_schema.column_privileges
where table_schema = 'public'
  and table_name = 'contact_enquiries'
order by grantee, privilege_type, column_name;
```

Expected: RLS is enabled; the only policies are admin `SELECT` and admin `UPDATE`; `authenticated` has `SELECT` and column-level `UPDATE` on `status`; `service_role` has `INSERT`; `anon` has no table privileges. No role has `DELETE` privileges. The Netlify function is the only public-submission path and uses the secret key server-side.

For end-to-end verification after the function exists, create one disposable enquiry. Using the publishable key while signed out, attempt `SELECT`, `PATCH`, and `DELETE`; each must be denied and the row must remain unchanged. Sign in as a non-admin and repeat `SELECT` and `PATCH`; the user must not see or change the row. Sign in as an approved admin: the admin can read it and change `status`, but cannot update `message`, `email`, or other columns. A public `INSERT` must not be possible outside the function.

Constraint checks can be run in a transaction in the SQL Editor: inserts with an unlisted `enquiry_type` or `status` should fail with a check-constraint error; roll back any test transaction afterward. Updating an enquiry should also advance `updated_at` automatically.

## 5. Create the first administrator

1. In **Authentication > Settings**, disable public sign-ups. Keep administrator account creation invite-only.
2. In **Authentication > Users**, invite the initial administrator to a controlled mailbox. Use a unique password and enable MFA for the account.
3. From a trusted server-side administrative environment, retrieve the user's Auth UUID and set `app_metadata.role` to `admin` using `auth.admin.updateUserById`. The admin API must use the secret key only on that trusted server; never run it in the React app. Preserve other existing `app_metadata` fields when updating it.

Example server-side operation (placeholders only):

```ts
const { data: { user }, error: lookupError } =
  await admin.auth.admin.getUserById('<auth-user-uuid>')

if (lookupError || !user) throw lookupError ?? new Error('User not found')

const { error } = await admin.auth.admin.updateUserById(user.id, {
  app_metadata: { ...user.app_metadata, role: 'admin' },
})

if (error) throw error
```

`admin` here is a Supabase client constructed in the trusted server environment with `SUPABASE_URL` and `SUPABASE_SECRET_KEY`. Do not put this operation in a client-side route or public Netlify endpoint. Supabase documents that this admin method is server-only and that `user_metadata` is user-editable; do not use `user_metadata` for authorization. See [updateUserById](https://supabase.com/docs/reference/javascript/auth-admin-updateuserbyid) and [user metadata guidance](https://supabase.com/docs/guides/auth/managing-user-data).

After changing `app_metadata`, sign out and sign in again (or refresh the session) so the account receives a token with the new claim. In an authenticated client, verify `getClaims()` returns `claims.app_metadata.role === 'admin'`. Do not paste a live access token into an external JWT decoder.

To remove administrator privileges, use the trusted admin API to fetch the current `app_metadata`, remove only its `role` key, and write the remaining metadata back. Revoke the user's sessions and require a new sign-in. An already-issued access token can retain its old role claim until it expires. For immediate revocation requirements, add a database-backed administrator allowlist check in a reviewed follow-up migration. See [Supabase sign-out/session behavior](https://supabase.com/docs/reference/javascript/auth-signout).

## Access model

`contact_enquiries` is not directly writable by browser roles. The Netlify function inserts with its server-only Supabase secret key. Authenticated browser access is limited by SQL grants and RLS: the signed JWT must contain `app_metadata.role = 'admin'` to read rows or update them, and SQL grants permit updates to `status` only. No public or regular-user read, update, or delete policy is created. The rate-limit table is private to its server-side RPC and has no browser grants.
