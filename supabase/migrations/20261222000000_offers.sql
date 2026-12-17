-- Milestone 9: offers.
-- * Products are priced one of two ways: a "plan" (a fixed price paid as a deposit plus monthly
--   payments, like a phone plan) or a "loan" (an amount and term the person chooses, with a
--   flat monthly interest rate and an upfront fee). Totals are always calculated, never typed.
-- * Applying happens on the partner's own website. Before leaving, the person agrees to a
--   one-tap consent naming the partner; Cashara passes only a reference number. That hand-off
--   is a row in referrals, with its status history in referral_events.
-- * offer_searches keeps a person's recent searches (category, purpose, amount, term only).
-- * Example partners and products, clearly marked, until real partners sign.

-- ---------------------------------------------------------------- products: two ways to price
alter table public.products drop column total_cost;
alter table public.products alter column amount drop not null;
alter table public.products alter column monthly drop not null;
alter table public.products alter column term_months drop not null;
alter table public.products
  add column pricing text not null default 'plan' check (pricing in ('plan', 'loan')),
  add column min_amount numeric(14, 2) check (min_amount > 0),
  add column max_amount numeric(14, 2),
  add column min_term integer check (min_term > 0),
  add column max_term integer,
  add column monthly_rate_pct numeric(6, 3) check (monthly_rate_pct >= 0 and monthly_rate_pct <= 30),
  add column upfront_fee_pct numeric(6, 3) not null default 0 check (upfront_fee_pct >= 0 and upfront_fee_pct <= 20),
  add column description text check (description is null or char_length(description) <= 300),
  -- The partner's application page. "{ref}" is replaced with the hand-off reference.
  add column apply_url text check (apply_url is null or apply_url ~ '^(https://|/offers/example-lender)'),
  add constraint products_priced check (
    (pricing = 'plan' and amount is not null and monthly is not null and term_months is not null)
    or (pricing = 'loan' and min_amount is not null and max_amount >= min_amount
        and min_term is not null and max_term >= min_term and monthly_rate_pct is not null)
  );
-- A plan's total, as before: deposit + monthly × term. A loan's total depends on the search.
alter table public.products add column total_cost numeric(16, 2)
  generated always as (case when pricing = 'plan' then deposit + monthly * term_months end) stored;

-- ---------------------------------------------------------------- hand-offs to partners
alter table public.referrals
  add column reference text unique check (reference is null or reference ~ '^CSH-[A-Z0-9]{10}$'),
  add column amount numeric(14, 2),
  add column term_months integer,
  add column monthly numeric(14, 2),
  add column total_cost numeric(16, 2);

create table public.referral_events (
  id uuid primary key default gen_random_uuid(),
  referral_id uuid not null references public.referrals (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index referral_events_referral_idx on public.referral_events (referral_id, created_at);
create trigger set_updated_at before update on public.referral_events for each row execute function public.set_updated_at();
create trigger referral_events_no_change before update on public.referral_events
  for each row execute function public.forbid_change();
alter table public.referral_events enable row level security;
revoke all on public.referral_events from anon, authenticated;
grant select on public.referral_events to authenticated;
create policy "People see only their own rows" on public.referral_events for select to authenticated
  using (user_id = (select auth.uid()));

-- Which status can follow which. Kept in step with src/domain/offers/handoff.ts (tested).
create or replace function public.referral_step_allowed(from_status text, to_status text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select (from_status, to_status) in (
    ('sent', 'approved'),
    ('sent', 'declined'),
    ('sent', 'withdrawn'),
    ('approved', 'funded'),
    ('approved', 'declined')
  )
$$;

create or replace function public.referrals_check_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.id, new.user_id, new.product_id, new.consent_id, new.reference, new.amount, new.term_months, new.monthly, new.total_cost, new.created_at)
     is distinct from
     (old.id, old.user_id, old.product_id, old.consent_id, old.reference, old.amount, old.term_months, old.monthly, old.total_cost, old.created_at) then
    raise exception 'A hand-off can''t be changed, only moved on a step' using errcode = 'insufficient_privilege';
  end if;
  if new.status is distinct from old.status and not public.referral_step_allowed(old.status, new.status) then
    raise exception 'A hand-off can''t go from % to %', old.status, new.status using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger referrals_check_change before update on public.referrals
  for each row execute function public.referrals_check_change();

-- People never write hand-offs directly: only through start_handoff below.
revoke insert, update, delete on public.referrals from authenticated;

-- ---------------------------------------------------------------- recent searches
create table public.offer_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category text not null check (category in ('loans_rent', 'phones_laptops', 'solar_power', 'cars', 'homes', 'business')),
  purpose text not null check (char_length(purpose) between 1 and 40),
  amount numeric(14, 2) check (amount > 0),
  term_months integer check (term_months > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index offer_searches_user_idx on public.offer_searches (user_id, created_at desc);
create trigger set_updated_at before update on public.offer_searches for each row execute function public.set_updated_at();
alter table public.offer_searches enable row level security;
revoke all on public.offer_searches from anon, authenticated;
grant select, insert, delete on public.offer_searches to authenticated;
create policy "People see only their own rows" on public.offer_searches for select to authenticated
  using (user_id = (select auth.uid()));
create policy "People save their own searches" on public.offer_searches for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "People delete their own searches" on public.offer_searches for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------- what people can do

-- Going to a partner's site: records the one-tap consent naming the partner and the hand-off,
-- together. Returns the reference to pass to the partner. At most 10 a day.
create or replace function public.start_handoff(
  p_product_id uuid,
  p_amount numeric,
  p_term_months integer,
  p_monthly numeric,
  p_total_cost numeric,
  p_wording_version text,
  p_wording_text text,
  p_ip inet,
  p_device text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  prod public.products;
  part public.partners;
  consent_id uuid;
  ref text;
  referral_id uuid;
begin
  if uid is null then
    raise exception 'Sign in first' using errcode = 'insufficient_privilege';
  end if;
  select * into prod from public.products where id = p_product_id and active;
  select * into part from public.partners where id = prod.partner_id and status in ('example', 'active');
  if prod.id is null or part.id is null then
    raise exception 'That offer isn''t available' using errcode = 'check_violation';
  end if;
  if (select count(*) from public.referrals where user_id = uid and created_at > now() - interval '1 day') >= 10 then
    raise exception 'Too many today' using errcode = 'P0429';
  end if;
  insert into public.consents (user_id, type, partner_id, wording_version, wording_text, ip, device)
    values (uid, 'partner_referral', part.id, p_wording_version, p_wording_text, p_ip, left(p_device, 300))
    returning id into consent_id;
  ref := 'CSH-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
  insert into public.referrals (user_id, product_id, consent_id, reference, amount, term_months, monthly, total_cost)
    values (uid, prod.id, consent_id, ref, p_amount, p_term_months, p_monthly, p_total_cost)
    returning id into referral_id;
  insert into public.referral_events (referral_id, user_id, status) values (referral_id, uid, 'sent');
  return ref;
end;
$$;

-- Withdrawing: as before, plus a hand-off still with the partner is marked withdrawn.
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
  r record;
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
  if c.type = 'partner_referral' then
    for r in select id from public.referrals where consent_id = c.id and status = 'sent' loop
      update public.referrals set status = 'withdrawn' where id = r.id;
      insert into public.referral_events (referral_id, user_id, status) values (r.id, uid, 'withdrawn');
    end loop;
  end if;
  update public.consents set withdrawn_at = now() where id = c.id;
end;
$$;

-- ---------------------------------------------------------------- what the team can do
-- Until partners report back automatically, the team records what a partner said.
create or replace function public.staff_update_handoff(
  p_staff_user_id uuid,
  p_referral_id uuid,
  p_status text,
  p_partner_reference text,
  p_fee_amount numeric
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r text := public.staff_role(p_staff_user_id);
  ref public.referrals;
  word text;
begin
  if r is null or r not in ('support', 'administrator') then
    raise exception 'Only support or administrators can update hand-offs' using errcode = 'insufficient_privilege';
  end if;
  select * into ref from public.referrals where id = p_referral_id for update;
  if ref.id is null then
    raise exception 'Hand-off not found' using errcode = 'no_data_found';
  end if;
  if p_status = 'withdrawn' then
    raise exception 'Only the person can withdraw' using errcode = 'insufficient_privilege';
  end if;
  update public.referrals
    set status = coalesce(p_status, status),
        partner_reference = coalesce(nullif(btrim(p_partner_reference), ''), partner_reference),
        fee_amount = coalesce(p_fee_amount, fee_amount)
    where id = ref.id;
  if p_status is not null and p_status is distinct from ref.status then
    insert into public.referral_events (referral_id, user_id, status) values (ref.id, ref.user_id, p_status);
    word := case p_status when 'approved' then 'The lender has replied to your application'
                          when 'declined' then 'The lender has replied to your application'
                          when 'funded' then 'The lender says your money has been paid out' end;
    insert into public.notifications (user_id, type, title, body)
      values (ref.user_id, 'offer_update', word, 'Open Offers, then Your applications, to see it.');
  end if;
  insert into public.audit_log (actor, actor_role, action, target_table, target_id)
    values (p_staff_user_id::text, r, 'update_handoff', 'referrals', ref.id);
end;
$$;

revoke all on function public.start_handoff(uuid, numeric, integer, numeric, numeric, text, text, inet, text) from public, anon, authenticated, service_role;
revoke all on function public.withdraw_consent(uuid) from public, anon, authenticated, service_role;
revoke all on function public.staff_update_handoff(uuid, uuid, text, text, numeric) from public, anon, authenticated, service_role;
grant execute on function public.start_handoff(uuid, numeric, integer, numeric, numeric, text, text, inet, text) to authenticated;
grant execute on function public.withdraw_consent(uuid) to authenticated;
grant execute on function public.staff_update_handoff(uuid, uuid, text, text, numeric) to service_role;

-- ---------------------------------------------------------------- example partners and products
-- EXAMPLES ONLY, marked is_example and "(example)". Never shown on the live app.
insert into public.partners (id, name, type, licence_number, regulator, status, is_example) values
  ('a0000000-0000-4000-8000-00000000000a', 'Lender A (example)', 'mfb', '[licence number]', 'CBN', 'example', true),
  ('a0000000-0000-4000-8000-00000000000b', 'Bank B (example)', 'bank', '[licence number]', 'CBN', 'example', true),
  ('a0000000-0000-4000-8000-00000000000f', 'Store F (example)', 'store', '[registration number]', 'FCCPC', 'example', true),
  ('a0000000-0000-4000-8000-000000000010', 'Solar G (example)', 'solar_provider', '[registration number]', 'FCCPC', 'example', true),
  ('a0000000-0000-4000-8000-000000000011', 'Motors H (example)', 'lender', '[licence number]', 'CBN', 'example', true),
  ('a0000000-0000-4000-8000-000000000012', 'Homes J (example)', 'bank', '[licence number]', 'CBN', 'example', true),
  ('a0000000-0000-4000-8000-000000000013', 'Business K (example)', 'mfb', '[licence number]', 'CBN', 'example', true)
  on conflict (id) do nothing;

insert into public.products (id, partner_id, category, name, description, pricing, amount, deposit, monthly, term_months,
                             min_amount, max_amount, min_term, max_term, monthly_rate_pct, upfront_fee_pct, rules, apply_url, active, is_example) values
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-00000000000a', 'loans_rent', 'Personal loan', 'For most purposes. Paid into your bank account.', 'loan', null, 0, null, null,
   50000, 1000000, 3, 12, 4.0, 1.0, '{"minOnTimeMonths": 6, "maxLate12m": 1, "noUnpaidAccounts": true}', '/offers/example-lender?ref={ref}', true, true),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-00000000000b', 'loans_rent', 'Salary loan', 'For people paid a salary into a bank account.', 'loan', null, 0, null, null,
   100000, 2000000, 3, 12, 2.5, 1.0, '{"minOnTimeMonths": 12, "maxLate12m": 0, "noUnpaidAccounts": true, "minScore": 650, "asks": ["income", "employment"]}', '/offers/example-lender?ref={ref}', true, true),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-00000000000b', 'loans_rent', 'Rent loan', 'Your landlord is paid directly; you repay monthly.', 'loan', null, 0, null, null,
   300000, 3000000, 6, 12, 3.0, 0, '{"minOnTimeMonths": 12, "maxLate12m": 0, "asks": ["income"]}', '/offers/example-lender?ref={ref}', true, true),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-00000000000f', 'phones_laptops', 'Smartphone payment plan', 'A mid-range smartphone, paid over 6 months.', 'plan', 250000, 50000, 38000, 6,
   null, null, null, null, null, 0, '{}', '/offers/example-lender?ref={ref}', true, true),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-00000000000f', 'phones_laptops', 'Laptop payment plan', 'A work laptop, paid over 6 months.', 'plan', 600000, 120000, 90000, 6,
   null, null, null, null, null, 0, '{"minOnTimeMonths": 3, "maxLate12m": 1}', '/offers/example-lender?ref={ref}', true, true),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000010', 'solar_power', 'Home solar, pay as you go', 'Panels, battery and fitting for lights, fans and a TV.', 'plan', 300000, 30000, 25000, 12,
   null, null, null, null, null, 0, '{}', '/offers/example-lender?ref={ref}', true, true),
  ('b0000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000011', 'cars', 'Car loan', 'For a new or used car from a dealer.', 'loan', null, 0, null, null,
   2000000, 10000000, 12, 48, 2.5, 1.5, '{"minOnTimeMonths": 12, "maxLate12m": 0, "noUnpaidAccounts": true, "minScore": 670, "asks": ["income", "employment"]}', '/offers/example-lender?ref={ref}', true, true),
  ('b0000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000012', 'homes', 'Home loan', 'Towards buying or building a home.', 'loan', null, 0, null, null,
   5000000, 50000000, 12, 60, 1.8, 1.0, '{"minOnTimeMonths": 24, "maxLate12m": 0, "noUnpaidAccounts": true, "minScore": 700, "asks": ["income", "employment", "address"]}', '/offers/example-lender?ref={ref}', true, true),
  ('b0000000-0000-4000-8000-000000000009', 'a0000000-0000-4000-8000-000000000013', 'business', 'Small business loan', 'For stock, equipment or running costs.', 'loan', null, 0, null, null,
   200000, 5000000, 3, 12, 3.5, 1.0, '{"minOnTimeMonths": 6, "maxLate12m": 1, "asks": ["income"]}', '/offers/example-lender?ref={ref}', true, true)
  on conflict (id) do nothing;
