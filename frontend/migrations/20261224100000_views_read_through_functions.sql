-- Fix: the backend forces security_invoker = true on every view (event trigger
-- amplify_views_security_invoker), so a view runs with the caller's rights, not its owner's.
-- The views here were written to run as their owner: anon and authenticated have no access to
-- profile_cards, referral_requests or referral_events, so every read of them failed with
-- "permission denied" (signed-out directory, My Requests, Incoming Requests, timelines).
--
-- Granting the base tables would expose columns the views deliberately hide (a company the owner
-- chose to hide, other users' requests). Instead each public view now reads from one narrow
-- security definer function that returns exactly the rows and columns the view returned before.
-- The public names and columns are unchanged, so the app needs no change.
--
-- Layout:
--   * view_rows.<name>: the original view, moved out of public. No client grants on it.
--   * view_rows.<name>_rows(): security definer, empty search_path, returns that view's rows.
--     The per-caller filter inside (auth.uid()) still applies, because auth.uid() reads the
--     caller's JWT, not the current role.
--   * public.<name>: select * from the function. This is what the Data API serves.
-- Clients get usage on view_rows only to call the functions; the schema holds nothing else.
create schema view_rows;
revoke all on schema view_rows from public;
grant usage on schema view_rows to anon, authenticated;
alter view public.referrer_directory set schema view_rows;
alter view public.sent_requests set schema view_rows;
alter view public.incoming_referrals set schema view_rows;
alter view public.referral_timeline set schema view_rows;
-- Grants move with a view; the moved views are internal now.
revoke all on view_rows.referrer_directory, view_rows.sent_requests, view_rows.incoming_referrals,
  view_rows.referral_timeline from anon, authenticated;
create function view_rows.referrer_directory_rows() returns setof view_rows.referrer_directory
language sql stable security definer set search_path = ''
as $$ select * from view_rows.referrer_directory $$;
create function view_rows.sent_requests_rows() returns setof view_rows.sent_requests
language sql stable security definer set search_path = ''
as $$ select * from view_rows.sent_requests $$;
create function view_rows.incoming_referrals_rows() returns setof view_rows.incoming_referrals
language sql stable security definer set search_path = ''
as $$ select * from view_rows.incoming_referrals $$;
create function view_rows.referral_timeline_rows() returns setof view_rows.referral_timeline
language sql stable security definer set search_path = ''
as $$ select * from view_rows.referral_timeline $$;
revoke all on function view_rows.referrer_directory_rows(), view_rows.sent_requests_rows(),
  view_rows.incoming_referrals_rows(), view_rows.referral_timeline_rows() from public;
grant execute on function view_rows.referrer_directory_rows() to anon, authenticated;
grant execute on function view_rows.sent_requests_rows(), view_rows.incoming_referrals_rows(),
  view_rows.referral_timeline_rows() to authenticated;
create view public.referrer_directory with (security_barrier = true) as
  select * from view_rows.referrer_directory_rows();
create view public.sent_requests with (security_barrier = true) as
  select * from view_rows.sent_requests_rows();
create view public.incoming_referrals with (security_barrier = true) as
  select * from view_rows.incoming_referrals_rows();
create view public.referral_timeline with (security_barrier = true) as
  select * from view_rows.referral_timeline_rows();
revoke all on public.referrer_directory, public.sent_requests, public.incoming_referrals,
  public.referral_timeline from anon, authenticated;
grant select on public.referrer_directory to anon, authenticated;
grant select on public.sent_requests, public.incoming_referrals, public.referral_timeline to authenticated;
