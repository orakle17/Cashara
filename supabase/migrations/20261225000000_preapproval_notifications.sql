-- Milestone 11: lenders' own checks (pre-approval) and notifications.
-- * A product can offer the lender's own check. Before it runs, the person agrees to a
--   consent naming the lender and what's sent (type preapproval_check). The lender's answer
--   is a likelihood, never an approval, and is used for 30 days.
-- * Notifications get an optional link. A monthly reminder job tells people about tips still
--   to do (and, in the pilot, a report over 3 months old). Never a nudge to borrow.

-- ---------------------------------------------------------------- lenders' checks
alter table public.consents drop constraint consents_type_check;
alter table public.consents add constraint consents_type_check
  check (type in ('credit_report_pull', 'partner_referral', 'marketing', 'dispute_to_crc', 'pilot_report_share', 'preapproval_check'));
alter table public.consents add constraint consents_preapproval_names_partner
  check (type <> 'preapproval_check' or partner_id is not null);

alter table public.products
  add column preapproval boolean not null default false,
  -- Whether the lender needs the person's BVN or NIN for its check (typed in, never stored).
  add column preapproval_needs_id boolean not null default false,
  -- What the lender says about its check showing on the person's credit report.
  add column check_shows_on_report text not null default 'unknown' check (check_shows_on_report in ('no', 'yes', 'unknown'));

create table public.preapproval_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  consent_id uuid not null references public.consents (id) on delete restrict,
  outcome text not null check (outcome in ('likely', 'unlikely', 'not_available')),
  is_example boolean not null default false,
  checked_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index preapproval_checks_user_idx on public.preapproval_checks (user_id, product_id, checked_at desc);
create trigger set_updated_at before update on public.preapproval_checks for each row execute function public.set_updated_at();
create trigger preapproval_checks_no_change before update on public.preapproval_checks
  for each row execute function public.forbid_change();

-- A result needs the person's current consent naming that product's lender.
create or replace function public.preapproval_needs_consent()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  c public.consents;
  partner uuid;
begin
  select * into c from public.consents where id = new.consent_id;
  select partner_id into partner from public.products where id = new.product_id and preapproval;
  if c.id is null or c.user_id is distinct from new.user_id or c.type <> 'preapproval_check'
     or partner is null or c.partner_id is distinct from partner or c.withdrawn_at is not null then
    raise exception 'A lender''s check needs a current consent naming that lender' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger preapproval_checks_need_consent before insert on public.preapproval_checks
  for each row execute function public.preapproval_needs_consent();

alter table public.preapproval_checks enable row level security;
revoke all on public.preapproval_checks from anon, authenticated;
grant select on public.preapproval_checks to authenticated;
create policy "People see only their own rows" on public.preapproval_checks for select to authenticated
  using (user_id = (select auth.uid()));
-- Results are written by the server (service role) with the lender's answer.

-- Records the person's consent to a lender's check. At most 10 checks a day.
create or replace function public.start_preapproval(
  p_product_id uuid,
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
  prod public.products;
  consent_id uuid;
begin
  if uid is null then
    raise exception 'Sign in first' using errcode = 'insufficient_privilege';
  end if;
  select * into prod from public.products where id = p_product_id and active and preapproval;
  if prod.id is null then
    raise exception 'This lender doesn''t offer a check' using errcode = 'check_violation';
  end if;
  if (select count(*) from public.consents where user_id = uid and type = 'preapproval_check'
      and granted_at > now() - interval '1 day') >= 10 then
    raise exception 'Too many today' using errcode = 'P0429';
  end if;
  insert into public.consents (user_id, type, partner_id, wording_version, wording_text, ip, device)
    values (uid, 'preapproval_check', prod.partner_id, p_wording_version, p_wording_text, p_ip, left(p_device, 300))
    returning id into consent_id;
  return consent_id;
end;
$$;
revoke all on function public.start_preapproval(uuid, text, text, inet, text) from public, anon, authenticated, service_role;
grant execute on function public.start_preapproval(uuid, text, text, inet, text) to authenticated;

-- ---------------------------------------------------------------- notifications
alter table public.notifications
  add column link text check (link is null or link ~ '^/[a-z]');

alter table public.profiles
  add column reminders boolean not null default true,
  add column last_reminded_at timestamptz;

-- Monthly reminders: tips still to do, and (in the pilot) a report over 3 months old.
-- At most once every 30 days per person, and only for people who haven't switched them off.
create or replace function public.send_monthly_reminders()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  p record;
  open_tips integer;
  stale boolean;
  sent integer := 0;
begin
  for p in
    select pr.user_id from public.profiles pr
    where pr.reminders and (pr.last_reminded_at is null or pr.last_reminded_at < now() - interval '30 days')
  loop
    select count(*) into open_tips
      from public.tips t join public.tip_sets s on s.id = t.tip_set_id
      where t.user_id = p.user_id and s.active and t.state <> 'done';
    if open_tips > 0 then
      insert into public.notifications (user_id, type, title, body, link)
        values (p.user_id, 'reminder',
                case when open_tips = 1 then 'You have 1 tip still to do' else 'You have ' || open_tips || ' tips still to do' end,
                'Each one you finish can make your record stronger.', '/tips');
    end if;
    stale := exists (
      select 1 from public.credit_reports r
      where r.user_id = p.user_id and r.source = 'pilot_import'
        and r.pulled_at = (select max(pulled_at) from public.credit_reports where user_id = p.user_id)
        and r.pulled_at < now() - interval '90 days'
    );
    if stale then
      insert into public.notifications (user_id, type, title, body, link)
        values (p.user_id, 'reminder', 'Your report is over 3 months old',
                'Share a newer report from CRC to keep your tips up to date.', '/welcome/upload');
    end if;
    if stale or open_tips > 0 then
      update public.profiles set last_reminded_at = now() where user_id = p.user_id;
      sent := sent + 1;
    end if;
  end loop;
  return sent;
end;
$$;
revoke all on function public.send_monthly_reminders() from public, anon, authenticated, service_role;
grant execute on function public.send_monthly_reminders() to service_role;

-- Daily at 09:00 Lagos time (08:00 UTC); each person gets at most one round a month.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('cashara-reminders', '0 8 * * *', 'select public.send_monthly_reminders()');
  end if;
end;
$$;

-- ---------------------------------------------------------------- examples
-- The example personal loan and car loan offer a lender's check, so it can be tried.
update public.products set preapproval = true, check_shows_on_report = 'no'
  where id = 'b0000000-0000-4000-8000-000000000001';
update public.products set preapproval = true, preapproval_needs_id = true, check_shows_on_report = 'unknown'
  where id = 'b0000000-0000-4000-8000-000000000007';
