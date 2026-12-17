-- Milestone 8a: launch readiness.
-- * launch_confirmations: items an administrator ticks off once the lawyer, CRC or the
--   founders confirm them (Team admin → Launch readiness).
-- * apply_retention(): deletes data older than the retention periods in app_settings. It does
--   nothing for a period that isn't set yet. Scheduled nightly where pg_cron is available.
-- * Limits on how often a person can raise disputes and download their data.

-- ---------------------------------------------------------------- launch confirmations
create table public.launch_confirmations (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z_]+\.[a-z_]+$'),
  confirmed_by uuid not null references public.staff_members (id) on delete restrict,
  note text not null check (char_length(note) between 3 and 500),
  confirmed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger set_updated_at before update on public.launch_confirmations for each row execute function public.set_updated_at();
alter table public.launch_confirmations enable row level security;
revoke all on public.launch_confirmations from anon, authenticated;

-- Tick or untick an item, with a note saying who confirmed it and how. Administrators only.
create or replace function public.staff_set_launch_item(
  p_staff_user_id uuid,
  p_key text,
  p_confirmed boolean,
  p_note text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r text := public.staff_role(p_staff_user_id);
  sid uuid := public.staff_member_id(p_staff_user_id);
begin
  if r is distinct from 'administrator' then
    raise exception 'Only administrators can confirm launch items' using errcode = 'insufficient_privilege';
  end if;
  if p_confirmed then
    insert into public.launch_confirmations (key, confirmed_by, note)
      values (p_key, sid, btrim(p_note))
      on conflict (key) do update set confirmed_by = excluded.confirmed_by, note = excluded.note, confirmed_at = now();
  else
    delete from public.launch_confirmations where key = p_key;
  end if;
  insert into public.audit_log (actor, actor_role, action, target_table, target_id)
    values (p_staff_user_id::text, r, case when p_confirmed then 'confirm_' else 'unconfirm_' end || p_key, 'launch_confirmations', null);
end;
$$;

-- ---------------------------------------------------------------- retention
-- Records that are never changed or deleted by hand (consents, audit log, dispute steps)
-- may be deleted only by the retention job, inside its own transaction.
create or replace function public.forbid_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' and current_setting('cashara.retention_run', true) = 'on' then
    return old;
  end if;
  raise exception '% rows in % can''t be changed or deleted', tg_op, tg_table_name
    using errcode = 'insufficient_privilege';
end;
$$;

insert into public.app_settings (key, value, note) values
  ('retention.example_sms_days', '1', 'Test texts in the example inbox (test builds only)')
  on conflict (key) do nothing;

create or replace function public.retention_value(p_key text)
returns integer
language sql
stable
set search_path = ''
as $$
  select case when jsonb_typeof(value) = 'number' then (value #>> '{}')::integer
              when jsonb_typeof(value) = 'string' and (value #>> '{}') ~ '^\d+$' then (value #>> '{}')::integer
         end
  from public.app_settings where key = p_key
$$;

-- Deletes what's older than each retention period that has been set. Returns what it did.
create or replace function public.apply_retention()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  reports_months integer := public.retention_value('retention.credit_reports_months');
  disputes_years integer := public.retention_value('retention.disputes_years');
  consents_years integer := public.retention_value('retention.consents_years');
  audit_years integer := public.retention_value('retention.audit_log_years');
  sms_days integer := coalesce(public.retention_value('retention.example_sms_days'), 1);
  n integer;
  done jsonb := '{}'::jsonb;
begin
  perform set_config('cashara.retention_run', 'on', true);

  delete from public.example_sms_inbox where created_at < now() - make_interval(days => sms_days);
  get diagnostics n = row_count;
  done := done || jsonb_build_object('example_texts', n);

  if reports_months is not null then
    -- Older reports go; each person's newest report always stays.
    delete from public.credit_reports r
      where r.pulled_at < now() - make_interval(months => reports_months)
        and exists (
          select 1 from public.credit_reports newer
          where newer.user_id = r.user_id and newer.pulled_at > r.pulled_at
        );
    get diagnostics n = row_count;
    done := done || jsonb_build_object('credit_reports', n);
  end if;

  if disputes_years is not null then
    delete from public.disputes
      where status in ('resolved_corrected', 'resolved_unchanged', 'withdrawn')
        and resolved_at < now() - make_interval(years => disputes_years);
    get diagnostics n = row_count;
    done := done || jsonb_build_object('disputes', n);
  end if;

  if consents_years is not null then
    -- Only consents that ended long enough ago and that nothing still points to.
    delete from public.consents c
      where coalesce(c.withdrawn_at, case when c.user_id is null then c.updated_at end)
            < now() - make_interval(years => consents_years)
        and not exists (select 1 from public.credit_reports x where x.consent_id = c.id)
        and not exists (select 1 from public.disputes x where x.consent_id = c.id)
        and not exists (select 1 from public.referrals x where x.consent_id = c.id)
        and not exists (select 1 from public.pilot_uploads x where x.consent_id = c.id);
    get diagnostics n = row_count;
    done := done || jsonb_build_object('consents', n);
  end if;

  if audit_years is not null then
    delete from public.audit_log where at < now() - make_interval(years => audit_years);
    get diagnostics n = row_count;
    done := done || jsonb_build_object('audit_log', n);
  end if;

  perform set_config('cashara.retention_run', 'off', true);
  insert into public.audit_log (actor, actor_role, action, target_table, target_id)
    values ('retention job', 'system', 'apply_retention', 'app_settings', null);
  return done;
end;
$$;

revoke all on function public.staff_set_launch_item(uuid, text, boolean, text) from public, anon, authenticated, service_role;
revoke all on function public.retention_value(text) from public, anon, authenticated, service_role;
revoke all on function public.apply_retention() from public, anon, authenticated, service_role;
grant execute on function public.staff_set_launch_item(uuid, text, boolean, text) to service_role;
grant execute on function public.apply_retention() to service_role;

-- Nightly at 02:00 Lagos time (01:00 UTC), where Supabase's scheduler is available.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('cashara-retention', '0 1 * * *', 'select public.apply_retention()');
  end if;
end;
$$;

-- ---------------------------------------------------------------- limits
-- Raising disputes: at most 5 a day per person (enough for a report with several mistakes).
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
  if (select count(*) from public.disputes where user_id = uid and created_at > now() - interval '1 day') >= 5 then
    raise exception 'Too many disputes today' using errcode = 'P0429';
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

-- Downloading your data: at most 10 an hour.
create or replace function public.log_data_download()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in to download your data' using errcode = 'insufficient_privilege';
  end if;
  if (select count(*) from public.audit_log
      where action = 'download_own_data' and target_id = auth.uid() and at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many downloads this hour' using errcode = 'P0429';
  end if;
  insert into public.audit_log (actor, actor_role, action, target_table, target_id)
    values ('person', 'system', 'download_own_data', 'auth.users', auth.uid());
end;
$$;
