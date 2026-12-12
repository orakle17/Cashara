-- Cashara initial schema (Milestone 1). See docs/SPEC.md → Data model.
--
-- Rules enforced here, not only in app code:
-- * Row-level security on every user-owned table: people only ever see their own rows.
-- * Consents are never edited or deleted, only withdrawn.
-- * A credit report can only be stored with a current report-pull consent from the same person.
-- * A referral needs a current consent naming that partner.
-- * Product totals are calculated by the database, so they always add up.
-- * Full BVNs have nowhere to go: only a 64-character hash and the last 4 digits.
-- * Raw reports are stored encrypted (by the server, with a key kept outside the database)
--   and users can't read that column.
-- * The audit log can be added to but never changed.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.forbid_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception '% rows in % can''t be changed or deleted', tg_op, tg_table_name
    using errcode = 'insufficient_privilege';
end;
$$;

-- ---------------------------------------------------------------------------
-- Partners and products (not user-owned; everyone signed in can read them)
-- ---------------------------------------------------------------------------

create table public.partners (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null check (type in ('lender', 'bank', 'mfb', 'store', 'solar_provider', 'credit_builder', 'other')),
  licence_number text,
  regulator text,
  status text not null default 'pending' check (status in ('example', 'pending', 'active', 'paused')),
  is_example boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners (id) on delete restrict,
  category text not null check (category in ('loans_rent', 'phones_laptops', 'solar_power', 'cars', 'homes', 'business')),
  name text not null,
  amount numeric(14, 2) not null check (amount >= 0),
  deposit numeric(14, 2) not null default 0 check (deposit >= 0),
  monthly numeric(14, 2) not null check (monthly >= 0),
  term_months integer not null check (term_months > 0),
  -- Always deposit + monthly × term (principle 5: show the total cost).
  total_cost numeric(16, 2) generated always as (deposit + monthly * term_months) stored,
  rules jsonb not null default '{}'::jsonb,
  active boolean not null default false,
  is_example boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_partner_id_idx on public.products (partner_id);

-- ---------------------------------------------------------------------------
-- People
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  full_name text,
  phone text check (phone ~ '^\+234[789][01][0-9]{8}$'),
  email text,
  state text,
  employment_type text check (employment_type in ('salaried', 'self_employed', 'business_owner', 'student', 'unemployed', 'other')),
  pay_frequency text check (pay_frequency in ('weekly', 'fortnightly', 'monthly', 'irregular')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.identity_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  provider text not null,
  status text not null check (status in ('pending', 'verified', 'not_found', 'details_mismatch', 'failed')),
  -- Keyed hash (HMAC-SHA256 with a secret pepper) and last 4 digits only. Never the full BVN.
  bvn_hash text check (bvn_hash ~ '^[0-9a-f]{64}$'),
  bvn_last4 text check (bvn_last4 ~ '^[0-9]{4}$'),
  name_match boolean,
  checked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index identity_checks_user_id_idx on public.identity_checks (user_id);

-- One row per consent; never edited, only withdrawn. Kept after account deletion where the
-- law requires (user_id is cleared, the record stays).
create table public.consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  type text not null check (type in ('credit_report_pull', 'partner_referral', 'marketing')),
  partner_id uuid references public.partners (id) on delete restrict,
  wording_version text not null,
  wording_text text not null,
  granted_at timestamptz not null default now(),
  withdrawn_at timestamptz,
  ip inet,
  device text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (type <> 'partner_referral' or partner_id is not null),
  check (withdrawn_at is null or withdrawn_at >= granted_at)
);
create index consents_user_id_idx on public.consents (user_id);

create or replace function public.consents_only_withdraw()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Clearing user_id is allowed so the record can outlive a deleted account.
  if new.user_id is null and old.user_id is not null
     and (new.id, new.type, new.partner_id, new.wording_version, new.wording_text, new.granted_at, new.withdrawn_at, new.ip, new.device, new.created_at)
     is not distinct from
         (old.id, old.type, old.partner_id, old.wording_version, old.wording_text, old.granted_at, old.withdrawn_at, old.ip, old.device, old.created_at) then
    new.updated_at = now();
    return new;
  end if;
  if old.withdrawn_at is not null then
    raise exception 'This consent was already withdrawn and can''t be changed' using errcode = 'insufficient_privilege';
  end if;
  if (new.id, new.user_id, new.type, new.partner_id, new.wording_version, new.wording_text, new.granted_at, new.ip, new.device, new.created_at)
     is distinct from
     (old.id, old.user_id, old.type, old.partner_id, old.wording_version, old.wording_text, old.granted_at, old.ip, old.device, old.created_at)
     or new.withdrawn_at is null then
    raise exception 'A consent can only be withdrawn, never edited' using errcode = 'insufficient_privilege';
  end if;
  new.updated_at = now();
  return new;
end;
$$;

create trigger consents_only_withdraw before update on public.consents
  for each row execute function public.consents_only_withdraw();
create trigger consents_no_delete before delete on public.consents
  for each row execute function public.forbid_change();

-- ---------------------------------------------------------------------------
-- Credit reports
-- ---------------------------------------------------------------------------

create table public.credit_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  bureau text not null check (bureau in ('CRC', 'FirstCentral', 'CreditRegistry')),
  file_status text not null check (file_status in ('found', 'no_file')),
  pulled_at timestamptz not null default now(),
  score integer check (score between 300 and 850),
  score_band text check (score_band in ('low', 'fair', 'good', 'great')),
  -- Encrypted by the server before it is stored, with a key kept outside the database.
  raw_report_encrypted bytea,
  source text not null default 'bureau' check (source in ('bureau', 'pilot_import')),
  consent_id uuid not null references public.consents (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((file_status = 'found') = (score is not null))
);
create index credit_reports_user_id_idx on public.credit_reports (user_id, pulled_at desc);

create or replace function public.require_report_consent()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  c public.consents;
begin
  select * into c from public.consents where id = new.consent_id;
  if c.id is null or c.user_id is distinct from new.user_id or c.type <> 'credit_report_pull'
     or c.granted_at > new.pulled_at or (c.withdrawn_at is not null and c.withdrawn_at <= new.pulled_at) then
    raise exception 'A credit report needs a current report-pull consent from the same person'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger credit_reports_require_consent before insert or update of consent_id, user_id, pulled_at on public.credit_reports
  for each row execute function public.require_report_consent();

create table public.report_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  report_id uuid not null references public.credit_reports (id) on delete cascade,
  account_type text not null,
  lender_name text not null,
  status text not null check (status in ('open', 'closed', 'in_default', 'written_off')),
  balance numeric(14, 2) not null check (balance >= 0),
  original_amount numeric(14, 2) not null check (original_amount >= 0),
  opened_on date,
  closed_on date,
  payments_on_time integer not null default 0 check (payments_on_time >= 0),
  payments_late integer not null default 0 check (payments_late >= 0),
  last_late_date date,
  -- Last 12 months, oldest first: on_time | late | none.
  monthly_history text[] not null default '{}',
  name_matches boolean not null default true,
  address_matches boolean not null default true,
  phone_matches boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (monthly_history <@ array['on_time', 'late', 'none']::text[])
);
create index report_accounts_report_id_idx on public.report_accounts (report_id);
create index report_accounts_user_id_idx on public.report_accounts (user_id);

create table public.report_enquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  report_id uuid not null references public.credit_reports (id) on delete cascade,
  lender_name text not null,
  enquiry_date date not null,
  purpose text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index report_enquiries_report_id_idx on public.report_enquiries (report_id);
create index report_enquiries_user_id_idx on public.report_enquiries (user_id);

create table public.score_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  report_id uuid references public.credit_reports (id) on delete set null,
  score integer not null check (score between 300 and 850),
  recorded_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index score_history_user_id_idx on public.score_history (user_id, recorded_at);

-- ---------------------------------------------------------------------------
-- Goals and tips
-- ---------------------------------------------------------------------------

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category text not null check (category in ('loans_rent', 'phones_laptops', 'solar_power', 'cars', 'homes', 'business')),
  description text,
  target_date date,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index goals_one_active_per_user on public.goals (user_id) where active;

-- The template library: written and approved once by the team, never per user.
create table public.tip_templates (
  id uuid primary key default gen_random_uuid(),
  finding_type text not null,
  version integer not null default 1,
  title_template text not null,
  detail_template text not null,
  active boolean not null default false,
  approved_at timestamptz,
  approved_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (finding_type, version)
);

create table public.tip_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  report_id uuid references public.credit_reports (id) on delete set null,
  goal_id uuid references public.goals (id) on delete set null,
  rules_version text not null,
  generated_at timestamptz not null default now(),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index tip_sets_one_active_per_user on public.tip_sets (user_id) where active;

create table public.tips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  tip_set_id uuid not null references public.tip_sets (id) on delete cascade,
  template_id uuid references public.tip_templates (id) on delete restrict,
  sort_order integer not null,
  title text not null,
  detail text not null,
  state text not null default 'to_do' check (state in ('to_do', 'in_progress', 'done')),
  progress_current integer check (progress_current >= 0),
  progress_target integer check (progress_target > 0),
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tip_set_id, sort_order)
);
create index tips_user_id_idx on public.tips (user_id);

-- "This isn't right" taps, read in the weekly report to fix rules and templates.
create table public.tip_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  tip_id uuid references public.tips (id) on delete set null,
  template_id uuid references public.tip_templates (id) on delete set null,
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Disputes, referrals, notifications
-- ---------------------------------------------------------------------------

create table public.disputes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  report_account_id uuid references public.report_accounts (id) on delete set null,
  report_enquiry_id uuid references public.report_enquiries (id) on delete set null,
  reason text not null check (reason in ('not_mine', 'wrong_details', 'wrong_balance', 'wrong_payment_status', 'other')),
  user_note text check (char_length(user_note) <= 1000),
  status text not null default 'submitted'
    check (status in ('submitted', 'preparing_letter', 'sent_to_bureau', 'resolved_corrected', 'resolved_unchanged', 'withdrawn')),
  bureau_reference text,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (report_account_id is not null or report_enquiry_id is not null)
);
create index disputes_user_id_idx on public.disputes (user_id);

create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete restrict,
  consent_id uuid not null references public.consents (id) on delete restrict,
  status text not null default 'sent' check (status in ('sent', 'approved', 'declined', 'funded', 'withdrawn')),
  partner_reference text,
  fee_amount numeric(14, 2) check (fee_amount >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index referrals_user_id_idx on public.referrals (user_id);

create or replace function public.require_referral_consent()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  c public.consents;
  product_partner uuid;
begin
  select * into c from public.consents where id = new.consent_id;
  select partner_id into product_partner from public.products where id = new.product_id;
  if c.id is null or c.user_id is distinct from new.user_id or c.type <> 'partner_referral'
     or c.partner_id is distinct from product_partner or c.withdrawn_at is not null then
    raise exception 'A referral needs a current consent naming this partner' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger referrals_require_consent before insert on public.referrals
  for each row execute function public.require_referral_consent();

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('report_change', 'reminder', 'new_tip', 'dispute_update', 'offer_update', 'system')),
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index notifications_user_id_idx on public.notifications (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Team-only tables: audit log, feature switches, settings
-- ---------------------------------------------------------------------------

-- Every admin view or change of personal data. Append-only.
create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor text not null,
  actor_role text check (actor_role in ('reviewer', 'support', 'administrator', 'system')),
  action text not null,
  target_table text not null,
  target_id uuid,
  at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index audit_log_target_idx on public.audit_log (target_table, target_id);
create trigger audit_log_no_update before update or delete on public.audit_log
  for each row execute function public.forbid_change();

create table public.feature_switches (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key in ('credit_builder', 'offers', 'preapproval', 'payments')),
  enabled boolean not null default false,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Retention periods and other settings the lawyer still has to confirm.
create table public.app_settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value jsonb,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.app_settings (key, value, note) values
  ('retention.credit_reports_months', null, 'Waiting on the lawyer'),
  ('retention.consents_years', null, 'Waiting on the lawyer'),
  ('retention.audit_log_years', null, 'Waiting on the lawyer'),
  ('retention.disputes_years', null, 'Waiting on the lawyer');

insert into public.feature_switches (key, enabled, note) values
  ('credit_builder', false, 'Switch on when the credit-builder partner signs'),
  ('offers', false, 'Switch on when the first offer partner signs'),
  ('preapproval', false, 'Switch on per partner that offers its own check'),
  ('payments', false, 'Switch on when the payment provider contract is signed');

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'partners', 'products', 'profiles', 'identity_checks', 'credit_reports', 'report_accounts',
    'report_enquiries', 'score_history', 'goals', 'tip_templates', 'tip_sets', 'tips', 'tip_feedback',
    'disputes', 'referrals', 'notifications', 'feature_switches', 'app_settings'
  ] loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'partners', 'products', 'profiles', 'identity_checks', 'consents', 'credit_reports', 'report_accounts',
    'report_enquiries', 'score_history', 'goals', 'tip_templates', 'tip_sets', 'tips', 'tip_feedback',
    'disputes', 'referrals', 'notifications', 'audit_log', 'feature_switches', 'app_settings'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    -- Start from nothing; grant back only what each table needs below.
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end;
$$;

-- Read-only to everyone signed in.
grant select on public.partners, public.products, public.tip_templates to authenticated;
create policy "Signed-in people can see partners" on public.partners for select to authenticated using (status in ('example', 'active'));
create policy "Signed-in people can see active products" on public.products for select to authenticated using (active);
create policy "Signed-in people can see active tip templates" on public.tip_templates for select to authenticated using (active);

-- Read your own rows. Written by the server (service role) unless granted below.
do $$
declare
  t text;
begin
  foreach t in array array[
    'identity_checks', 'report_accounts', 'report_enquiries', 'score_history', 'tip_sets', 'tips',
    'disputes', 'referrals'
  ] loop
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy "People see only their own rows" on public.%I for select to authenticated using (user_id = (select auth.uid()))', t);
  end loop;
end;
$$;

-- Credit reports: everything except the encrypted raw report.
grant select (id, user_id, bureau, file_status, pulled_at, score, score_band, source, consent_id, created_at, updated_at)
  on public.credit_reports to authenticated;
create policy "People see only their own reports" on public.credit_reports for select to authenticated
  using (user_id = (select auth.uid()));

-- Profiles and goals: people manage their own.
grant select, insert, update on public.profiles to authenticated;
create policy "People see their own profile" on public.profiles for select to authenticated using (user_id = (select auth.uid()));
create policy "People create their own profile" on public.profiles for insert to authenticated with check (user_id = (select auth.uid()));
create policy "People update their own profile" on public.profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select, insert, update, delete on public.goals to authenticated;
create policy "People manage their own goals" on public.goals for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Consents: give and see your own; the only change allowed is withdrawing (see trigger).
grant select, insert on public.consents to authenticated;
grant update (withdrawn_at) on public.consents to authenticated;
create policy "People see their own consents" on public.consents for select to authenticated using (user_id = (select auth.uid()));
create policy "People give their own consents" on public.consents for insert to authenticated
  with check (user_id = (select auth.uid()) and withdrawn_at is null);
create policy "People withdraw their own consents" on public.consents for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Disputes: raise your own.
grant insert (report_account_id, report_enquiry_id, reason, user_note, user_id) on public.disputes to authenticated;
create policy "People raise their own disputes" on public.disputes for insert to authenticated
  with check (user_id = (select auth.uid()));

-- "This isn't right" feedback.
grant select, insert on public.tip_feedback to authenticated;
create policy "People see their own feedback" on public.tip_feedback for select to authenticated using (user_id = (select auth.uid()));
create policy "People send their own feedback" on public.tip_feedback for insert to authenticated with check (user_id = (select auth.uid()));

-- Notifications: read your own and mark them read.
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
create policy "People see their own notifications" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "People mark their own notifications read" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- audit_log, feature_switches and app_settings: no access for app users at all.
-- The server reads and writes them with the service role.
