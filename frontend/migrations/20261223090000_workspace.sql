-- Workspace: profile editing, privacy and notification settings, referral requests, their
-- timeline, and in-app notifications. Replaces the removed FastAPI /api/v1 workspace.
--
-- Who can see and do what:
--   * profiles: a user reads and edits only their own row, and only the columns granted below.
--     Identity and verification columns (id, role, email_domain, verified, is_sample) stay
--     read-only to clients.
--   * Other people's profiles are read through the referrer_directory view, which applies the
--     owner's privacy settings (listed, show_company, show_response, show_linkedin) in the
--     database, so a hidden field is never sent to the browser.
--   * referral_requests, referral_events: no client grants at all. Requests are created and
--     answered through the two functions below; each side reads them through a view that is
--     filtered to the caller. A candidate's email is revealed to the referrer only once the
--     request is accepted.
--   * notifications: written only by triggers. A user reads their own and may flip `read`.

-- 1. Settings columns on profiles ------------------------------------------------------------

alter table public.profiles
  add column listed boolean not null default true,
  add column show_company boolean not null default true,
  add column show_response boolean not null default true,
  add column show_linkedin boolean not null default false,
  add column email_new_request boolean not null default true,
  add column email_replies boolean not null default true,
  add column email_digest boolean not null default false,
  add column app_new_request boolean not null default true,
  add column app_replies boolean not null default true;

-- Sample profiles are public showcase data; keep their LinkedIn link visible.
update public.profiles set show_linkedin = true where is_sample;

-- Only the owner's own edits reach this trigger; platform writes (seeds, migrations) pass through.
create function private.profiles_guard_update() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;

  new.username := lower(btrim(new.username));
  new.full_name := btrim(new.full_name);
  new.company := nullif(btrim(new.company), '');

  -- Only employees can take requests or keep a company.
  if new.role = 'seeker' then
    new.open_to_referring := false;
    new.company := null;
  end if;

  return new;
end;
$$;

create trigger profiles_guard_update
  before update on public.profiles
  for each row execute function private.profiles_guard_update();

create policy "profiles_update_own" on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

grant update (
  username, full_name, company, title, full_title, bio, about, tags, role_family, linkedin,
  open_to_referring, who_can_request, listed, show_company, show_response, show_linkedin,
  email_new_request, email_replies, email_digest, app_new_request, app_replies
) on public.profiles to authenticated;

-- 2. Requests, events and notifications ---------------------------------------------------------

create table public.referral_requests (
  id           uuid primary key default gen_random_uuid(),
  candidate_id text not null references public.profiles(id) on delete cascade,
  referrer_id  text not null references public.profiles(id) on delete cascade,
  role         text not null check (char_length(role) between 1 and 120),
  job_url      text not null check (char_length(job_url) <= 2048 and job_url ~* '^https://[^[:space:]]+$'),
  message      text not null check (char_length(message) between 1 and 500),
  status       text not null default 'pending' check (status in ('pending', 'accepted', 'referred', 'declined')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  -- First time the referrer acted on the request. Drives the referrer's response time.
  responded_at timestamptz,
  constraint referral_requests_not_self check (candidate_id <> referrer_id)
);

-- One request per role to the same referrer.
create unique index referral_requests_one_per_role
  on public.referral_requests (candidate_id, referrer_id, lower(role));
create index referral_requests_referrer_idx on public.referral_requests (referrer_id, created_at desc);
create index referral_requests_candidate_idx on public.referral_requests (candidate_id, created_at desc);

create table public.referral_events (
  id         bigint generated always as identity primary key,
  request_id uuid not null references public.referral_requests(id) on delete cascade,
  label      text not null,
  created_at timestamptz not null default now()
);
create index referral_events_request_idx on public.referral_events (request_id, id);

create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    text not null references public.profiles(id) on delete cascade,
  text       text not null,
  link       text not null,
  audience   text not null default 'all' check (audience in ('all', 'employee')),
  read       boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

alter table public.referral_requests enable row level security;
alter table public.referral_events enable row level security;
alter table public.notifications enable row level security;

-- Deny by default: no table access for clients unless granted below.
revoke all on public.referral_requests from anon, authenticated;
revoke all on public.referral_events from anon, authenticated;
revoke all on public.notifications from anon, authenticated;

create policy "notifications_select_own" on public.notifications for select
  to authenticated using ((select auth.uid()) = user_id);
create policy "notifications_update_own" on public.notifications for update
  to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select on public.notifications to authenticated;
grant update (read) on public.notifications to authenticated;

-- 3. Triggers: timeline and notifications ------------------------------------------------------

create function private.referral_requests_after_insert() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_wants boolean;
begin
  insert into public.referral_events (request_id, label, created_at) values (new.id, 'Request sent', new.created_at);

  select p.full_name into v_name from public.profiles p where p.id = new.candidate_id;
  select p.app_new_request into v_wants from public.profiles p where p.id = new.referrer_id;
  if coalesce(v_wants, false) then
    insert into public.notifications (user_id, text, link, audience)
    values (new.referrer_id, left(v_name || ' asked you for a referral: ' || new.role, 200), '/referrals/' || new.id, 'employee');
  end if;
  return new;
end;
$$;

create trigger referral_requests_after_insert
  after insert on public.referral_requests
  for each row execute function private.referral_requests_after_insert();

create function private.referral_requests_after_update() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_wants boolean;
  v_label text;
  v_verb text;
begin
  if new.status = old.status then
    return new;
  end if;

  v_label := case new.status when 'accepted' then 'Accepted' when 'referred' then 'Referred' else 'Declined' end;
  v_verb := case new.status when 'accepted' then 'accepted' when 'referred' then 'referred you for' else 'declined' end;
  insert into public.referral_events (request_id, label, created_at) values (new.id, v_label, new.updated_at);

  select p.full_name into v_name from public.profiles p where p.id = new.referrer_id;
  select p.app_replies into v_wants from public.profiles p where p.id = new.candidate_id;
  if coalesce(v_wants, false) then
    insert into public.notifications (user_id, text, link, audience)
    values (new.candidate_id, left(v_name || ' ' || v_verb || ' your request: ' || new.role, 200), '/requests/' || new.id, 'all');
  end if;
  return new;
end;
$$;

create trigger referral_requests_after_update
  after update of status on public.referral_requests
  for each row execute function private.referral_requests_after_update();

-- 4. Functions the client calls -----------------------------------------------------------------

create function public.send_referral_request(p_referrer_username text, p_role text, p_job_url text, p_message text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me  public.profiles;
  v_ref public.profiles;
  v_id  uuid;
begin
  if auth.uid() is null then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;

  select * into v_me from public.profiles where id = auth.uid();
  if not found then
    raise exception 'profile_required' using errcode = '42501';
  end if;

  select * into v_ref from public.profiles where username = lower(btrim(p_referrer_username));
  if not found or v_ref.role <> 'employee' or not v_ref.open_to_referring or not v_ref.listed
     or not v_ref.verified or v_ref.is_sample then
    raise exception 'referrer_unavailable';
  end if;
  if v_ref.id = v_me.id then
    raise exception 'own_profile';
  end if;
  if v_ref.who_can_request = 'seekers' and v_me.role <> 'seeker' then
    raise exception 'seekers_only';
  end if;

  -- A simple brake on spam: ten new requests per rolling day.
  if (select count(*) from public.referral_requests
        where candidate_id = v_me.id and created_at > now() - interval '1 day') >= 10 then
    raise exception 'rate_limited';
  end if;

  insert into public.referral_requests (candidate_id, referrer_id, role, job_url, message)
  values (v_me.id, v_ref.id, btrim(p_role), btrim(p_job_url), btrim(p_message))
  returning id into v_id;

  return v_id;
end;
$$;

create function public.set_referral_status(p_request_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old text;
begin
  if auth.uid() is null then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;

  select status into v_old from public.referral_requests
    where id = p_request_id and referrer_id = auth.uid() for update;
  if not found then
    raise exception 'request_not_found';
  end if;

  if not ((v_old = 'pending' and p_status in ('accepted', 'declined'))
       or (v_old = 'accepted' and p_status = 'referred')) then
    raise exception 'invalid_transition';
  end if;

  update public.referral_requests
    set status = p_status, updated_at = now(), responded_at = coalesce(responded_at, now())
    where id = p_request_id;
end;
$$;

revoke all on function public.send_referral_request(text, text, text, text) from public, anon;
revoke all on function public.set_referral_status(uuid, text) from public, anon;
grant execute on function public.send_referral_request(text, text, text, text) to authenticated;
grant execute on function public.set_referral_status(uuid, text) to authenticated;

-- 5. Views --------------------------------------------------------------------------------------
-- Views run with their owner's rights, so each one filters to the caller or to public rows itself.

-- Internal: every profile with the owner's privacy settings applied. Not granted to clients.
create view public.profile_cards with (security_barrier = true) as
select
  p.id, p.username, p.full_name, p.role,
  case when p.show_company then p.company end as company,
  case when p.show_company then p.email_domain else '' end as email_domain,
  p.verified, p.title, p.full_title, p.bio, p.about, p.tags, p.role_family,
  case when p.show_response then coalesce(r.hours, p.response_hours) end as response_hours,
  p.open_to_referring,
  (p.active_referrer or exists (
    select 1 from public.referral_requests q
    where q.referrer_id = p.id and q.status = 'referred' and q.updated_at > now() - interval '90 days'
  )) as active_referrer,
  p.who_can_request,
  case when p.show_linkedin then p.linkedin end as linkedin,
  p.is_sample,
  (p.role = 'employee' and p.open_to_referring and p.listed and (p.verified or p.is_sample)) as is_listed
from public.profiles p
left join lateral (
  -- Average hours to first reply over the last 20 answered requests, kept within 1 to 720.
  select least(720, greatest(1, ceil(avg(extract(epoch from l.responded_at - l.created_at) / 3600))))::int as hours
  from (
    select q.responded_at, q.created_at from public.referral_requests q
    where q.referrer_id = p.id and q.responded_at is not null
    order by q.responded_at desc limit 20
  ) l
) r on true;

-- Public: listed referrers only, with no id.
create view public.referrer_directory with (security_barrier = true) as
select
  username, full_name, role, company, email_domain, verified, title, full_title, bio, about, tags,
  role_family, response_hours, open_to_referring, active_referrer, who_can_request, linkedin, is_sample
from public.profile_cards
where is_listed;

-- The signed-in candidate's own requests, with the referrer's public card.
create view public.sent_requests with (security_barrier = true) as
select
  q.id, q.role, q.job_url, q.message, q.status, q.created_at,
  jsonb_build_object(
    'username', c.username, 'full_name', c.full_name, 'company', c.company, 'email_domain', c.email_domain,
    'verified', c.verified, 'title', c.title, 'full_title', c.full_title, 'bio', c.bio, 'about', c.about,
    'tags', c.tags, 'role_family', c.role_family, 'response_hours', c.response_hours,
    'open_to_referring', c.open_to_referring, 'active_referrer', c.active_referrer,
    'who_can_request', c.who_can_request, 'linkedin', c.linkedin, 'is_sample', c.is_sample
  ) as referrer
from public.referral_requests q
join public.profile_cards c on c.id = q.referrer_id
where q.candidate_id = auth.uid();

-- The signed-in referrer's incoming requests. The candidate's email appears only after accepting.
create view public.incoming_referrals with (security_barrier = true) as
select
  q.id, q.role, q.job_url, q.message, q.status, q.created_at,
  c.full_name as candidate_name,
  coalesce(c.title, '') as candidate_headline,
  case when q.status in ('accepted', 'referred') then u.email else '' end as candidate_email,
  c.tags as skills
from public.referral_requests q
join public.profiles c on c.id = q.candidate_id
join auth."user" u on u.id = c.id
where q.referrer_id = auth.uid();

-- Timeline events of requests the caller sent or received.
create view public.referral_timeline with (security_barrier = true) as
select e.request_id, e.label, e.created_at
from public.referral_events e
join public.referral_requests q on q.id = e.request_id
where auth.uid() in (q.candidate_id, q.referrer_id);

-- The directory no longer reads profiles directly: the listed-row policy and the signed-out
-- column grant are replaced by referrer_directory, which honors the privacy settings.
drop policy "profiles_select_listed" on public.profiles;
revoke select on public.profiles from anon;

revoke all on public.profile_cards from anon, authenticated;
revoke all on public.referrer_directory, public.sent_requests, public.incoming_referrals,
  public.referral_timeline from anon, authenticated;
grant select on public.referrer_directory to anon, authenticated;
grant select on public.sent_requests, public.incoming_referrals, public.referral_timeline to authenticated;
