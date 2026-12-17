-- Milestone 7: pilot import. Until the CRC agreement is live, a person can upload the
-- self-enquiry report they got from CRC; the team types it in, a second team member checks
-- it, and it's published into the same tables a CRC pull uses (source = 'pilot_import').
-- Once CRC is live, CASHARA_REPORT_ROUTES=bureau switches the upload route off.
-- * Files are encrypted by the server before they're stored, in a private bucket that only
--   the server (service role) can reach.
-- * A pilot report links to the person's pilot consent, like a pull links to its consent.

-- ---------------------------------------------------------------- consent type
alter table public.consents drop constraint consents_type_check;
alter table public.consents add constraint consents_type_check
  check (type in ('credit_report_pull', 'partner_referral', 'marketing', 'dispute_to_crc', 'pilot_report_share'));

-- A pilot report links to a pilot consent. The report is dated when CRC made it, which can
-- be before the person shared it, so only the consent's being current is checked.
create or replace function public.require_report_consent()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  c public.consents;
begin
  select * into c from public.consents where id = new.consent_id;
  if new.source = 'pilot_import' then
    if c.id is null or c.user_id is distinct from new.user_id or c.type <> 'pilot_report_share'
       or c.withdrawn_at is not null then
      raise exception 'A shared report needs the person''s current consent to share it'
        using errcode = 'check_violation';
    end if;
    return new;
  end if;
  if c.id is null or c.user_id is distinct from new.user_id or c.type <> 'credit_report_pull'
     or c.granted_at > new.pulled_at or (c.withdrawn_at is not null and c.withdrawn_at <= new.pulled_at) then
    raise exception 'A credit report needs a current report-pull consent from the same person'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger credit_reports_require_consent on public.credit_reports;
create trigger credit_reports_require_consent
  before insert or update of consent_id, user_id, pulled_at, source on public.credit_reports
  for each row execute function public.require_report_consent();

-- ---------------------------------------------------------------- uploads
create table public.pilot_uploads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  consent_id uuid not null references public.consents (id) on delete restrict,
  full_name text not null check (char_length(full_name) between 2 and 120),
  -- [{ "path": "<user id>/<file>", "type": "application/pdf", "size": 123 }]
  files jsonb not null check (jsonb_typeof(files) = 'array' and jsonb_array_length(files) between 1 and 5),
  status text not null default 'waiting'
    check (status in ('waiting', 'entering', 'checking', 'published', 'needs_new_file', 'withdrawn')),
  entry jsonb,
  entered_by uuid references public.staff_members (id) on delete restrict,
  checked_by uuid references public.staff_members (id) on delete restrict,
  message text check (message is null or char_length(message) <= 600),
  report_id uuid references public.credit_reports (id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Published only after a second team member checked it.
  check (status <> 'published' or (checked_by is not null and entered_by is not null and checked_by <> entered_by and published_at is not null))
);
create index pilot_uploads_user_id_idx on public.pilot_uploads (user_id, created_at desc);
create index pilot_uploads_status_idx on public.pilot_uploads (status, created_at);
-- One upload in progress per person.
create unique index pilot_uploads_one_open on public.pilot_uploads (user_id)
  where status in ('waiting', 'entering', 'checking');

create trigger set_updated_at before update on public.pilot_uploads for each row execute function public.set_updated_at();

alter table public.pilot_uploads enable row level security;
revoke all on public.pilot_uploads from anon, authenticated;
-- People see where their upload is, and the team's message; not the entry or who did it.
grant select (id, user_id, status, message, report_id, created_at, updated_at) on public.pilot_uploads to authenticated;
create policy "People see only their own rows" on public.pilot_uploads for select to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------- what people can do

create or replace function public.start_pilot_upload(
  p_full_name text,
  p_files jsonb,
  p_wording_version text,
  p_wording_text text,
  p_ip inet,
  p_device text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  f jsonb;
  consent_id uuid;
  upload_id uuid;
begin
  if uid is null then
    raise exception 'Sign in to share your report' using errcode = 'insufficient_privilege';
  end if;
  if jsonb_typeof(p_files) <> 'array' then
    raise exception 'Files must be a list' using errcode = 'check_violation';
  end if;
  for f in select * from jsonb_array_elements(p_files) loop
    if f ->> 'path' is null or left(f ->> 'path', 37) <> uid::text || '/' then
      raise exception 'Files must be your own' using errcode = 'check_violation';
    end if;
  end loop;
  insert into public.consents (user_id, type, wording_version, wording_text, ip, device)
    values (uid, 'pilot_report_share', p_wording_version, p_wording_text, p_ip, left(p_device, 300))
    returning id into consent_id;
  insert into public.pilot_uploads (user_id, consent_id, full_name, files)
    values (uid, consent_id, btrim(p_full_name), p_files)
    returning id into upload_id;
  return upload_id;
end;
$$;

-- Withdrawing: as before, plus a shared report not yet published is stopped.
create or replace function public.withdraw_consent(p_consent_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  c public.consents;
  d public.disputes;
begin
  select * into c from public.consents where id = p_consent_id and user_id = uid for update;
  if c.id is null then
    raise exception 'Consent not found' using errcode = 'no_data_found';
  end if;
  if c.withdrawn_at is not null then
    raise exception 'This consent was already withdrawn' using errcode = 'check_violation';
  end if;
  if c.type = 'dispute_to_crc' then
    select * into d from public.disputes where consent_id = c.id for update;
    if d.id is not null and d.status not in ('submitted', 'preparing_letter') then
      raise exception 'This dispute was already sent to CRC' using errcode = 'check_violation';
    end if;
    if d.id is not null then
      update public.disputes set status = 'withdrawn' where id = d.id;
      insert into public.dispute_events (dispute_id, user_id, status) values (d.id, uid, 'withdrawn');
    end if;
  end if;
  if c.type = 'pilot_report_share' then
    update public.pilot_uploads set status = 'withdrawn'
      where consent_id = c.id and status in ('waiting', 'entering', 'checking', 'needs_new_file');
  end if;
  update public.consents set withdrawn_at = now() where id = c.id;
end;
$$;

-- ---------------------------------------------------------------- what the team can do
-- Called by the server (service role) after it has checked two-step sign-in.

create or replace function public.staff_member_id(p_staff_user_id uuid)
returns uuid
language sql
stable
set search_path = ''
as $$
  select id from public.staff_members where user_id = p_staff_user_id and active
$$;

-- Save what's typed in so far; p_submit sends it to a second team member to check.
create or replace function public.staff_save_pilot_entry(
  p_staff_user_id uuid,
  p_upload_id uuid,
  p_entry jsonb,
  p_submit boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r text := public.staff_role(p_staff_user_id);
  sid uuid := public.staff_member_id(p_staff_user_id);
  u public.pilot_uploads;
begin
  if r is null or r not in ('support', 'administrator') then
    raise exception 'Only support or administrators can enter reports' using errcode = 'insufficient_privilege';
  end if;
  select * into u from public.pilot_uploads where id = p_upload_id for update;
  if u.id is null or u.status not in ('waiting', 'entering') then
    raise exception 'This report can''t be edited now' using errcode = 'check_violation';
  end if;
  update public.pilot_uploads
    set entry = p_entry,
        entered_by = sid,
        checked_by = null,
        status = case when p_submit then 'checking' else 'entering' end
    where id = u.id;
  insert into public.audit_log (actor, actor_role, action, target_table, target_id)
    values (p_staff_user_id::text, r, case when p_submit then 'submit_pilot_entry' else 'save_pilot_entry' end, 'pilot_uploads', u.id);
end;
$$;

-- The checker sends it back with a note, or the team asks the person for a new file.
create or replace function public.staff_return_pilot(
  p_staff_user_id uuid,
  p_upload_id uuid,
  p_to text,
  p_message text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r text := public.staff_role(p_staff_user_id);
  u public.pilot_uploads;
  msg text := nullif(btrim(p_message), '');
begin
  if r is null or r not in ('support', 'administrator') then
    raise exception 'Only support or administrators can do this' using errcode = 'insufficient_privilege';
  end if;
  select * into u from public.pilot_uploads where id = p_upload_id for update;
  if u.id is null then
    raise exception 'Upload not found' using errcode = 'no_data_found';
  end if;
  if p_to = 'entering' and u.status = 'checking' then
    update public.pilot_uploads set status = 'entering' where id = u.id;
  elsif p_to = 'needs_new_file' and u.status in ('waiting', 'entering', 'checking') then
    if msg is null then
      raise exception 'Tell the person what''s wrong with the file' using errcode = 'check_violation';
    end if;
    update public.pilot_uploads set status = 'needs_new_file', message = msg where id = u.id;
    insert into public.notifications (user_id, type, title, body)
      values (u.user_id, 'report_change', 'We need a new copy of your report', msg);
  else
    raise exception 'That step isn''t possible from here' using errcode = 'check_violation';
  end if;
  insert into public.audit_log (actor, actor_role, action, target_table, target_id)
    values (p_staff_user_id::text, r, 'return_pilot_' || p_to, 'pilot_uploads', u.id);
end;
$$;

-- A second team member publishes the report the server saved from the checked entry.
create or replace function public.staff_publish_pilot(
  p_staff_user_id uuid,
  p_upload_id uuid,
  p_report_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r text := public.staff_role(p_staff_user_id);
  sid uuid := public.staff_member_id(p_staff_user_id);
  u public.pilot_uploads;
  rep public.credit_reports;
begin
  if r is null or r not in ('support', 'administrator') then
    raise exception 'Only support or administrators can publish reports' using errcode = 'insufficient_privilege';
  end if;
  select * into u from public.pilot_uploads where id = p_upload_id for update;
  if u.id is null or u.status <> 'checking' then
    raise exception 'This report isn''t waiting to be checked' using errcode = 'check_violation';
  end if;
  if u.entered_by = sid then
    raise exception 'A different team member must check this report' using errcode = 'check_violation';
  end if;
  select * into rep from public.credit_reports where id = p_report_id;
  if rep.id is null or rep.user_id <> u.user_id or rep.source <> 'pilot_import' or rep.consent_id <> u.consent_id then
    raise exception 'That report doesn''t belong to this upload' using errcode = 'check_violation';
  end if;
  update public.pilot_uploads
    set status = 'published', checked_by = sid, report_id = rep.id, published_at = now(), message = null
    where id = u.id;
  insert into public.notifications (user_id, type, title, body)
    values (u.user_id, 'report_change', 'Your credit report is ready', 'Open Cashara to see your report and tips.');
  insert into public.audit_log (actor, actor_role, action, target_table, target_id)
    values (p_staff_user_id::text, r, 'publish_pilot', 'pilot_uploads', u.id);
end;
$$;

revoke all on function public.start_pilot_upload(text, jsonb, text, text, inet, text) from public, anon, authenticated, service_role;
revoke all on function public.withdraw_consent(uuid) from public, anon, authenticated, service_role;
revoke all on function public.staff_member_id(uuid) from public, anon, authenticated, service_role;
revoke all on function public.staff_save_pilot_entry(uuid, uuid, jsonb, boolean) from public, anon, authenticated, service_role;
revoke all on function public.staff_return_pilot(uuid, uuid, text, text) from public, anon, authenticated, service_role;
revoke all on function public.staff_publish_pilot(uuid, uuid, uuid) from public, anon, authenticated, service_role;
grant execute on function public.start_pilot_upload(text, jsonb, text, text, inet, text) to authenticated;
grant execute on function public.withdraw_consent(uuid) to authenticated;
grant execute on function public.staff_member_id(uuid) to service_role;
grant execute on function public.staff_save_pilot_entry(uuid, uuid, jsonb, boolean) to service_role;
grant execute on function public.staff_return_pilot(uuid, uuid, text, text) to service_role;
grant execute on function public.staff_publish_pilot(uuid, uuid, uuid) to service_role;

-- ---------------------------------------------------------------- file storage
-- Private bucket: no policies, so only the service role (the server) can read or write.
-- Skipped where Supabase Storage isn't present (the local test database).
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit)
      values ('pilot-reports', 'pilot-reports', false, 5242880)
      on conflict (id) do nothing;
  end if;
end;
$$;
