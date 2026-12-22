-- Referrer directory: public referrer fields on profiles, a signed-out read policy for listed
-- referrers, and sample profiles for the showcase.
--
-- Who can see what:
--   * A listed referrer (an employee who is open to referring and is verified, or is a sample
--     profile) is readable by anyone, signed in or not, but only through the columns granted
--     to anon below. No email address is stored in profiles.
--   * Everything else in profiles stays readable by its owner only (profiles_select_own).
-- Nothing here lets a client write the new columns; editing them is the settings feature.

alter table public.profiles
  add column title text check (title is null or char_length(title) between 1 and 80),
  add column full_title text check (full_title is null or char_length(full_title) between 1 and 120),
  add column bio text check (bio is null or char_length(bio) between 1 and 200),
  add column about text check (about is null or char_length(about) between 1 and 2000),
  add column tags text[] not null default '{}' check (cardinality(tags) <= 12),
  add column role_family text check (role_family is null or role_family in ('Engineering', 'Product', 'Data', 'Management')),
  -- Typical hours to reply to a request. Set for sample profiles; computed from real
  -- requests once the requests feature moves to Amplify.
  add column response_hours integer check (response_hours is null or response_hours between 1 and 720),
  add column open_to_referring boolean not null default false,
  add column active_referrer boolean not null default false,
  add column who_can_request text not null default 'seekers' check (who_can_request in ('members', 'seekers')),
  add column linkedin text check (linkedin is null or linkedin ~ '^https://(www\.)?linkedin\.com/'),
  -- Generated showcase data. Shown with a "Sample profile" label and never as verified.
  add column is_sample boolean not null default false,
  add constraint profiles_sample_not_verified check (not (is_sample and verified));

create index profiles_listed_idx on public.profiles (username)
  where role = 'employee' and open_to_referring;

-- Same function as before, with one change: rows written by the platform (a seed run as the
-- database admin) keep the values they set. Inserts through the Data API still run as anon or
-- authenticated and get every identity column from the caller's JWT.
create or replace function private.profiles_set_identity() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_email  text    := lower(coalesce(auth.email(), ''));
  v_domain text    := split_part(v_email, '@', 2);
  v_email_verified boolean := coalesce((auth.jwt() ->> 'email_verified')::boolean, false);
begin
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;

  if auth.uid() is null then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;

  new.id := auth.uid();
  new.username := lower(btrim(new.username));
  new.full_name := left(coalesce(nullif(btrim(auth.jwt() ->> 'name'), ''), new.username), 80);
  new.email_domain := v_domain;
  new.created_at := now();
  new.is_sample := false;
  new.open_to_referring := false;
  new.active_referrer := false;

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

create policy "profiles_select_listed" on public.profiles for select
  to anon, authenticated
  using (role = 'employee' and open_to_referring and (verified or is_sample));

-- Signed-out visitors get the public columns only: never id or created_at.
grant select (
  username, full_name, role, company, email_domain, verified, title, full_title, bio, about,
  tags, role_family, response_hours, open_to_referring, active_referrer, who_can_request,
  linkedin, is_sample
) on public.profiles to anon;
