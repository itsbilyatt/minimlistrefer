-- Fix: the incoming_referrals view read the candidate's email from auth."user", which the view's
-- owner may not be allowed to read ("permission denied" for every signed-in workspace load).
-- The email is now copied from the caller's own JWT when the request is sent, into a column
-- clients cannot read directly. The view still reveals it only after the referrer accepts.

alter table public.referral_requests add column candidate_email text not null default '';

create or replace function public.send_referral_request(p_referrer_username text, p_role text, p_job_url text, p_message text)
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

  if (select count(*) from public.referral_requests
        where candidate_id = v_me.id and created_at > now() - interval '1 day') >= 10 then
    raise exception 'rate_limited';
  end if;

  insert into public.referral_requests (candidate_id, referrer_id, role, job_url, message, candidate_email)
  values (v_me.id, v_ref.id, btrim(p_role), btrim(p_job_url), btrim(p_message), lower(coalesce(auth.email(), '')))
  returning id into v_id;

  return v_id;
end;
$$;

create or replace view public.incoming_referrals with (security_barrier = true) as
select
  q.id, q.role, q.job_url, q.message, q.status, q.created_at,
  c.full_name as candidate_name,
  coalesce(c.title, '') as candidate_headline,
  case when q.status in ('accepted', 'referred') then q.candidate_email else '' end as candidate_email,
  c.tags as skills
from public.referral_requests q
join public.profiles c on c.id = q.candidate_id
where q.referrer_id = auth.uid();
