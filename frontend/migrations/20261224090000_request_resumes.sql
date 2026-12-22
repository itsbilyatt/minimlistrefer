-- Resume attachments for referral requests, stored in Postgres (the backend has no file storage).
--
-- Who can see and do what:
--   * request_resumes: no client grants at all. A resume is written only by send_referral_request
--     and read only through get_request_resume.
--   * The candidate can always download their own resume. The referrer can download it only after
--     accepting the request, the same rule that keeps the candidate's email private until then.
--   * The sent_requests and incoming_referrals views expose the file name and size, never the bytes.
-- Limits are enforced here, not only in the browser: PDF, DOC or DOCX, at most 2 MB, and the file's
-- first bytes must match its extension.
create table public.request_resumes (
  request_id   uuid primary key references public.referral_requests(id) on delete cascade,
  file_name    text not null check (char_length(file_name) between 1 and 120 and file_name ~* '\.(pdf|doc|docx)$'),
  content_type text not null check (content_type in (
    'application/pdf', 'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  )),
  size_bytes   integer not null check (size_bytes between 1 and 2097152),
  content      bytea not null check (octet_length(content) = size_bytes),
  created_at   timestamptz not null default now()
);
alter table public.request_resumes enable row level security;
revoke all on public.request_resumes from anon, authenticated;
-- send_referral_request gains two optional parameters. Drop the four-argument version so the
-- Data API never has two overloads to choose from.
drop function public.send_referral_request(text, text, text, text);
create function public.send_referral_request(
  p_referrer_username text, p_role text, p_job_url text, p_message text,
  p_resume_name text default null, p_resume_base64 text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me    public.profiles;
  v_ref   public.profiles;
  v_id    uuid;
  v_name  text;
  v_bytes bytea;
  v_type  text;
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
  -- Validate the resume before anything is written. Both parts or neither.
  if (p_resume_name is null) <> (p_resume_base64 is null) then
    raise exception 'invalid_resume';
  end if;
  if p_resume_base64 is not null then
    v_name := btrim(p_resume_name);
    -- 2 MB of bytes is about 2.8 million base64 characters; reject larger text before decoding it.
    if char_length(p_resume_base64) > 2800000 then
      raise exception 'resume_too_large';
    end if;
    if char_length(v_name) not between 1 and 120 or v_name !~* '\.(pdf|doc|docx)$'
       or v_name ~ '[\\/:*?"<>|[:cntrl:]]' then
      raise exception 'invalid_resume';
    end if;
    begin
      v_bytes := decode(p_resume_base64, 'base64');
    exception when others then
      raise exception 'invalid_resume';
    end;
    if octet_length(v_bytes) = 0 then
      raise exception 'invalid_resume';
    end if;
    if octet_length(v_bytes) > 2097152 then
      raise exception 'resume_too_large';
    end if;
    -- The extension picks the type, and the file's first bytes must agree with it.
    if lower(v_name) like '%.pdf' and substring(v_bytes from 1 for 5) = '\x255044462d'::bytea then
      v_type := 'application/pdf';
    elsif lower(v_name) like '%.docx' and substring(v_bytes from 1 for 4) = '\x504b0304'::bytea then
      v_type := 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    elsif lower(v_name) like '%.doc' and substring(v_bytes from 1 for 4) = '\xd0cf11e0'::bytea then
      v_type := 'application/msword';
    else
      raise exception 'invalid_resume';
    end if;
  end if;
  insert into public.referral_requests (candidate_id, referrer_id, role, job_url, message, candidate_email)
  values (v_me.id, v_ref.id, btrim(p_role), btrim(p_job_url), btrim(p_message), lower(coalesce(auth.email(), '')))
  returning id into v_id;
  if v_bytes is not null then
    insert into public.request_resumes (request_id, file_name, content_type, size_bytes, content)
    values (v_id, v_name, v_type, octet_length(v_bytes), v_bytes);
  end if;
  return v_id;
end;
$$;
revoke all on function public.send_referral_request(text, text, text, text, text, text) from public, anon;
grant execute on function public.send_referral_request(text, text, text, text, text, text) to authenticated;
-- Download: the candidate always, the referrer only once the request is accepted or referred.
create function public.get_request_resume(p_request_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_file public.request_resumes;
begin
  if auth.uid() is null then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;
  select r.* into v_file
  from public.request_resumes r
  join public.referral_requests q on q.id = r.request_id
  where r.request_id = p_request_id
    and (q.candidate_id = auth.uid()
         or (q.referrer_id = auth.uid() and q.status in ('accepted', 'referred')));
  if not found then
    raise exception 'resume_not_found';
  end if;
  return jsonb_build_object(
    'file_name', v_file.file_name,
    'content_type', v_file.content_type,
    'content_base64', replace(encode(v_file.content, 'base64'), E'\n', '')
  );
end;
$$;
revoke all on function public.get_request_resume(uuid) from public, anon;
grant execute on function public.get_request_resume(uuid) to authenticated;
-- The two request views gain the attachment's name and size (new columns go last).
create or replace view public.sent_requests with (security_barrier = true) as
select
  q.id, q.role, q.job_url, q.message, q.status, q.created_at,
  jsonb_build_object(
    'username', c.username, 'full_name', c.full_name, 'company', c.company, 'email_domain', c.email_domain,
    'verified', c.verified, 'title', c.title, 'full_title', c.full_title, 'bio', c.bio, 'about', c.about,
    'tags', c.tags, 'role_family', c.role_family, 'response_hours', c.response_hours,
    'open_to_referring', c.open_to_referring, 'active_referrer', c.active_referrer,
    'who_can_request', c.who_can_request, 'linkedin', c.linkedin, 'is_sample', c.is_sample
  ) as referrer,
  rr.file_name as resume_name,
  rr.size_bytes as resume_size
from public.referral_requests q
join public.profile_cards c on c.id = q.referrer_id
left join public.request_resumes rr on rr.request_id = q.id
where q.candidate_id = auth.uid();
create or replace view public.incoming_referrals with (security_barrier = true) as
select
  q.id, q.role, q.job_url, q.message, q.status, q.created_at,
  c.full_name as candidate_name,
  coalesce(c.title, '') as candidate_headline,
  case when q.status in ('accepted', 'referred') then q.candidate_email else '' end as candidate_email,
  c.tags as skills,
  rr.file_name as resume_name,
  rr.size_bytes as resume_size
from public.referral_requests q
join public.profiles c on c.id = q.candidate_id
left join public.request_resumes rr on rr.request_id = q.id
where q.referrer_id = auth.uid();
