-- Profiles: one row per sign-in user, written by the app at the user's first sign-in.
--
-- Trust model: the browser may choose only username, role and company. Everything that
-- decides identity or the verified badge (id, full_name, email_domain, verified) is set
-- by the trigger below from the caller's JWT, so a client cannot claim another user's
-- row or a verified domain it has not confirmed.

create schema if not exists private;

create table public.profiles (
  id           text primary key default auth.uid() references auth."user"(id) on delete cascade,
  username     text not null unique
               check (username ~ '^[a-z0-9_-]{3,30}$')
               check (username <> all (array[
                 'admin', 'api', 'settings', 'directory', 'u', 'dashboard', 'requests', 'referrals',
                 'notifications', 'signin', 'signup', 'terms', 'privacy', 'support', 'help'
               ])),
  full_name    text not null check (char_length(full_name) between 1 and 80),
  role         text not null check (role in ('seeker', 'employee')),
  company      text check (company is null or char_length(company) between 1 and 100),
  -- Domain of the confirmed account email. Kept private; shown only when verified.
  email_domain text not null,
  verified     boolean not null default false,
  created_at   timestamptz not null default now(),
  constraint profiles_employee_company check (role <> 'employee' or company is not null),
  constraint profiles_seeker_no_company check (role <> 'seeker' or company is null)
);

create function private.profiles_set_identity() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_email  text    := lower(coalesce(auth.email(), ''));
  v_domain text    := split_part(v_email, '@', 2);
  v_email_verified boolean := coalesce((auth.jwt() ->> 'email_verified')::boolean, false);
begin
  if auth.uid() is null then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;

  new.id := auth.uid();
  new.username := lower(btrim(new.username));
  new.full_name := left(coalesce(nullif(btrim(auth.jwt() ->> 'name'), ''), new.username), 80);
  new.email_domain := v_domain;
  new.created_at := now();

  if new.role = 'employee' then
    -- Personal mailboxes cannot prove employment.
    if v_domain = '' or v_domain = any (array[
      'gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com',
      'proton.me', 'protonmail.com', 'aol.com'
    ]) then
      raise exception 'work_email_required';
    end if;
    new.company := nullif(btrim(new.company), '');
    -- Sign-in requires a confirmed address, so this is the proof of the work email.
    new.verified := v_email_verified;
  else
    new.company := null;
    new.verified := false;
  end if;

  return new;
end;
$$;

create trigger profiles_set_identity
  before insert on public.profiles
  for each row execute function private.profiles_set_identity();

alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles for select
  to authenticated using ((select auth.uid()) = id);
create policy "profiles_insert_own" on public.profiles for insert
  to authenticated with check ((select auth.uid()) = id);

-- Column grants: the client can never write id, full_name, email_domain or verified.
-- No update or delete yet; profile editing is a later feature.
grant select on public.profiles to authenticated;
grant insert (username, role, company) on public.profiles to authenticated;
