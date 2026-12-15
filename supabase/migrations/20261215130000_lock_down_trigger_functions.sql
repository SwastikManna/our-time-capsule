-- Trigger functions run without the caller needing EXECUTE, so they should not be callable through the API.
-- Already applied to the live project; kept here so the migration history matches.
revoke execute on function public.protect_capsule_owner_fields() from public, anon, authenticated;
revoke execute on function public.capsule_members_role_only() from public, anon, authenticated;
alter function public.capsule_members_role_only() set search_path = public;
