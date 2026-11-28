create table public.contact_enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  enquiry_type text not null,
  message text not null,
  status text not null default 'new',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint contact_enquiries_enquiry_type_check
    check (enquiry_type in ('general', 'furniture', 'collaboration', 'other')),
  constraint contact_enquiries_status_check
    check (status in ('new', 'contacted', 'completed'))
);

create index contact_enquiries_created_at_idx
  on public.contact_enquiries (created_at);

create index contact_enquiries_status_idx
  on public.contact_enquiries (status);

create index contact_enquiries_email_idx
  on public.contact_enquiries (email);

create or replace function public.set_contact_enquiries_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

create trigger contact_enquiries_set_updated_at
before update on public.contact_enquiries
for each row
execute function public.set_contact_enquiries_updated_at();

revoke all on function public.set_contact_enquiries_updated_at()
  from public, anon, authenticated;

alter table public.contact_enquiries enable row level security;

-- Remove default/public grants first. The function's server-only secret key
-- maps to service_role; browser clients use authenticated and remain RLS-bound.
revoke all privileges on table public.contact_enquiries
  from public, anon, authenticated, service_role;

grant insert on table public.contact_enquiries to service_role;
grant select on table public.contact_enquiries to authenticated;
grant update (status) on table public.contact_enquiries to authenticated;

create policy contact_enquiries_admin_select
  on public.contact_enquiries
  for select
  to authenticated
  using (
    (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

create policy contact_enquiries_admin_update_status
  on public.contact_enquiries
  for update
  to authenticated
  using (
    (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  )
  with check (
    (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

