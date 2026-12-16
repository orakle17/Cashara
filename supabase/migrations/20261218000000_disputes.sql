-- Milestone 5: disputes.
-- * A person raises a dispute about one of their own report records. Tapping "Send" also
--   records their consent for Cashara to send the dispute to CRC for them.
-- * Each change of step is kept in dispute_events, which the person can read.
-- * Team notes are in dispute_notes, which people can never read.
-- * Team members and their roles are in staff_members. Nobody can add themselves.
-- * People and the team change disputes only through the functions below, so the rules
--   (allowed steps, consent before sending to CRC, audit log) hold whoever calls them.

-- ---------------------------------------------------------------- consent type
alter table public.consents drop constraint consents_type_check;
alter table public.consents add constraint consents_type_check
  check (type in ('credit_report_pull', 'partner_referral', 'marketing', 'dispute_to_crc'));

-- ---------------------------------------------------------------- staff
create table public.staff_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  role text not null check (role in ('reviewer', 'support', 'administrator')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- disputes
alter table public.disputes add column consent_id uuid references public.consents (id) on delete restrict;
-- Disputes before this migration (none in use) can't be sent without a consent.
alter table public.disputes drop constraint disputes_status_check;
alter table public.disputes add constraint disputes_status_check
  check (status in ('submitted', 'preparing_letter', 'sent_to_bureau', 'resolved_corrected', 'resolved_unchanged', 'withdrawn'));
-- A dispute names its record when raised (checked by the trigger below); the link is cleared
-- if old report rows are ever deleted, and the dispute stays.
alter table public.disputes drop constraint disputes_check;
alter table public.disputes add constraint disputes_bureau_reference_length
  check (bureau_reference is null or char_length(bureau_reference) <= 80);

-- One open dispute per record.
create unique index disputes_one_open_per_account on public.disputes (report_account_id)
  where status in ('submitted', 'preparing_letter', 'sent_to_bureau') and report_account_id is not null;
create unique index disputes_one_open_per_enquiry on public.disputes (report_enquiry_id)
  where status in ('submitted', 'preparing_letter', 'sent_to_bureau') and report_enquiry_id is not null;
create index disputes_status_idx on public.disputes (status, created_at);

-- What the person sees: one row per step, with an optional message from the team.
create table public.dispute_events (
  id uuid primary key default gen_random_uuid(),
  dispute_id uuid not null references public.disputes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null,
  message text check (message is null or char_length(message) <= 600),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index dispute_events_dispute_idx on public.dispute_events (dispute_id, created_at);
create index dispute_events_user_id_idx on public.dispute_events (user_id);

-- Team only.
create table public.dispute_notes (
  id uuid primary key default gen_random_uuid(),
  dispute_id uuid not null references public.disputes (id) on delete cascade,
  staff_id uuid not null references public.staff_members (id) on delete restrict,
  note text not null check (char_length(note) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index dispute_notes_dispute_idx on public.dispute_notes (dispute_id, created_at);

create trigger set_updated_at before update on public.staff_members for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.dispute_events for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.dispute_notes for each row execute function public.set_updated_at();
-- Steps and notes are never edited. (They go only when the person's account is deleted.)
create trigger dispute_events_no_change before update on public.dispute_events
  for each row execute function public.forbid_change();
create trigger dispute_notes_no_change before update on public.dispute_notes
  for each row execute function public.forbid_change();

-- ---------------------------------------------------------------- rules on every change

-- Which step can follow which. Kept in step with src/domain/disputes/status.ts (tested).
create or replace function public.dispute_step_allowed(from_status text, to_status text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select (from_status, to_status) in (
    ('submitted', 'preparing_letter'),
    ('submitted', 'withdrawn'),
    ('preparing_letter', 'sent_to_bureau'),
    ('preparing_letter', 'withdrawn'),
    ('sent_to_bureau', 'resolved_corrected'),
    ('sent_to_bureau', 'resolved_unchanged')
  )
$$;

create or replace function public.disputes_check()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  c public.consents;
begin
  if tg_op = 'INSERT' then
    if new.status <> 'submitted' then
      raise exception 'A new dispute starts as submitted' using errcode = 'check_violation';
    end if;
    select * into c from public.consents where id = new.consent_id;
    if c.id is null or c.user_id is distinct from new.user_id or c.type <> 'dispute_to_crc' or c.withdrawn_at is not null then
      raise exception 'A dispute needs the person''s consent to send it to CRC' using errcode = 'check_violation';
    end if;
    if new.report_account_id is not null and not exists (
      select 1 from public.report_accounts a where a.id = new.report_account_id and a.user_id = new.user_id
    ) or new.report_enquiry_id is not null and not exists (
      select 1 from public.report_enquiries e where e.id = new.report_enquiry_id and e.user_id = new.user_id
    ) then
      raise exception 'A dispute must be about your own record' using errcode = 'check_violation';
    end if;
    if (new.report_account_id is null) = (new.report_enquiry_id is null) then
      raise exception 'A dispute is about one record' using errcode = 'check_violation';
    end if;
    return new;
  end if;

  -- The record links may only be cleared (when old report rows are deleted).
  if (new.id, new.user_id, new.reason, new.user_note, new.consent_id, new.created_at)
     is distinct from (old.id, old.user_id, old.reason, old.user_note, old.consent_id, old.created_at)
     or new.report_account_id is distinct from old.report_account_id and new.report_account_id is not null
     or new.report_enquiry_id is distinct from old.report_enquiry_id and new.report_enquiry_id is not null then
    raise exception 'What the person sent can''t be changed' using errcode = 'insufficient_privilege';
  end if;
  if new.status is distinct from old.status then
    if not public.dispute_step_allowed(old.status, new.status) then
      raise exception 'A dispute can''t go from % to %', old.status, new.status using errcode = 'check_violation';
    end if;
    if new.status = 'sent_to_bureau' then
      select * into c from public.consents where id = new.consent_id;
      if c.id is null or c.type <> 'dispute_to_crc' or c.withdrawn_at is not null then
        raise exception 'Only send a dispute to CRC with a current consent' using errcode = 'check_violation';
      end if;
    end if;
    new.resolved_at = case when new.status in ('resolved_corrected', 'resolved_unchanged', 'withdrawn') then now() end;
  end if;
  return new;
end;
$$;

create trigger disputes_check before insert or update on public.disputes
  for each row execute function public.disputes_check();

-- ---------------------------------------------------------------- access
alter table public.staff_members enable row level security;
alter table public.dispute_events enable row level security;
alter table public.dispute_notes enable row level security;
revoke all on public.staff_members, public.dispute_events, public.dispute_notes from anon, authenticated;

-- People only read their disputes and steps; changes go through the functions below.
revoke insert on public.disputes from authenticated;
drop policy "People raise their own disputes" on public.disputes;
grant select on public.dispute_events to authenticated;
create policy "People see only their own rows" on public.dispute_events for select to authenticated
  using (user_id = (select auth.uid()));
-- staff_members and dispute_notes: no access for app users. The server uses the service role.

-- ---------------------------------------------------------------- what people can do

-- Raise a dispute and record the consent to send it to CRC, together.
create or replace function public.raise_dispute(
  p_report_account_id uuid,
  p_report_enquiry_id uuid,
  p_reason text,
  p_note text,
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
  consent_id uuid;
  dispute_id uuid;
begin
  if uid is null then
    raise exception 'Sign in to raise a dispute' using errcode = 'insufficient_privilege';
  end if;
  if p_report_enquiry_id is not null and p_reason not in ('not_mine', 'other') then
    raise exception 'That reason doesn''t fit a lender search' using errcode = 'check_violation';
  end if;
  insert into public.consents (user_id, type, wording_version, wording_text, ip, device)
    values (uid, 'dispute_to_crc', p_wording_version, p_wording_text, p_ip, left(p_device, 300))
    returning id into consent_id;
  insert into public.disputes (user_id, report_account_id, report_enquiry_id, reason, user_note, consent_id)
    values (uid, p_report_account_id, p_report_enquiry_id, p_reason, nullif(btrim(p_note), ''), consent_id)
    returning id into dispute_id;
  insert into public.dispute_events (dispute_id, user_id, status) values (dispute_id, uid, 'submitted');
  return dispute_id;
end;
$$;

-- Withdraw a dispute before it goes to CRC. Also withdraws the consent to send it.
create or replace function public.withdraw_dispute(p_dispute_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  d public.disputes;
begin
  select * into d from public.disputes where id = p_dispute_id and user_id = uid for update;
  if d.id is null then
    raise exception 'Dispute not found' using errcode = 'no_data_found';
  end if;
  update public.disputes set status = 'withdrawn' where id = d.id;
  update public.consents set withdrawn_at = now() where id = d.consent_id and withdrawn_at is null;
  insert into public.dispute_events (dispute_id, user_id, status) values (d.id, uid, 'withdrawn');
end;
$$;

-- ---------------------------------------------------------------- what the team can do
-- Called by the server (service role) only after it has checked two-step sign-in.

create or replace function public.staff_role(p_staff_user_id uuid)
returns text
language sql
stable
set search_path = ''
as $$
  select role from public.staff_members where user_id = p_staff_user_id and active
$$;

create or replace function public.staff_update_dispute(
  p_staff_user_id uuid,
  p_dispute_id uuid,
  p_status text,
  p_message text,
  p_bureau_reference text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r text := public.staff_role(p_staff_user_id);
  d public.disputes;
  msg text := nullif(btrim(p_message), '');
begin
  if r is null or r not in ('support', 'administrator') then
    raise exception 'Only support or administrators can change disputes' using errcode = 'insufficient_privilege';
  end if;
  select * into d from public.disputes where id = p_dispute_id for update;
  if d.id is null then
    raise exception 'Dispute not found' using errcode = 'no_data_found';
  end if;
  if p_status = 'withdrawn' then
    raise exception 'Only the person can withdraw their dispute' using errcode = 'insufficient_privilege';
  end if;
  update public.disputes
    set status = coalesce(p_status, status),
        bureau_reference = coalesce(nullif(btrim(p_bureau_reference), ''), bureau_reference)
    where id = d.id;
  if p_status is distinct from d.status and p_status is not null or msg is not null then
    insert into public.dispute_events (dispute_id, user_id, status, message)
      values (d.id, d.user_id, coalesce(p_status, d.status), msg);
    insert into public.notifications (user_id, type, title, body)
      values (d.user_id, 'dispute_update', 'Your dispute has an update', 'Open Report, then Disputes, to see it.');
  end if;
  insert into public.audit_log (actor, actor_role, action, target_table, target_id)
    values (p_staff_user_id::text, r, 'update_dispute', 'disputes', d.id);
end;
$$;

create or replace function public.staff_add_dispute_note(p_staff_user_id uuid, p_dispute_id uuid, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r text := public.staff_role(p_staff_user_id);
begin
  if r is null or r not in ('support', 'administrator') then
    raise exception 'Only support or administrators can add notes' using errcode = 'insufficient_privilege';
  end if;
  insert into public.dispute_notes (dispute_id, staff_id, note)
    select p_dispute_id, s.id, btrim(p_note) from public.staff_members s where s.user_id = p_staff_user_id;
  insert into public.audit_log (actor, actor_role, action, target_table, target_id)
    values (p_staff_user_id::text, r, 'add_dispute_note', 'disputes', p_dispute_id);
end;
$$;

-- Every admin view of personal data is logged.
create or replace function public.staff_log_view(p_staff_user_id uuid, p_target_table text, p_target_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r text := public.staff_role(p_staff_user_id);
begin
  if r is null then
    raise exception 'Not a team member' using errcode = 'insufficient_privilege';
  end if;
  insert into public.audit_log (actor, actor_role, action, target_table, target_id)
    values (p_staff_user_id::text, r, 'view', p_target_table, p_target_id);
end;
$$;

revoke all on function public.raise_dispute(uuid, uuid, text, text, text, text, inet, text) from public, anon, authenticated, service_role;
revoke all on function public.withdraw_dispute(uuid) from public, anon, authenticated, service_role;
revoke all on function public.staff_role(uuid) from public, anon, authenticated, service_role;
revoke all on function public.staff_update_dispute(uuid, uuid, text, text, text) from public, anon, authenticated, service_role;
revoke all on function public.staff_add_dispute_note(uuid, uuid, text) from public, anon, authenticated, service_role;
revoke all on function public.staff_log_view(uuid, text, uuid) from public, anon, authenticated, service_role;
grant execute on function public.raise_dispute(uuid, uuid, text, text, text, text, inet, text) to authenticated;
grant execute on function public.withdraw_dispute(uuid) to authenticated;
grant execute on function public.staff_role(uuid) to service_role;
grant execute on function public.staff_update_dispute(uuid, uuid, text, text, text) to service_role;
grant execute on function public.staff_add_dispute_note(uuid, uuid, text) to service_role;
grant execute on function public.staff_log_view(uuid, text, uuid) to service_role;
