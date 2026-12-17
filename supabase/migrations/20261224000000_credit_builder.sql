-- Milestone 10: credit builder.
-- * A credit builder is a product from a licensed partner: an amount is held in a locked
--   account, the person pays monthly, each payment is reported to CRC, and the amount comes
--   back at the end. Priced as "builder": locked amount, monthly payment, term and a fee.
-- * reports_to_crc: the team ticks it only once a partner confirms it reports every month.
--   A credit builder can't be saved without it; starter offers show on Build only with it.
-- * credit_builder_waitlist: "Tell me when it's ready", until a partner's credit builder is live.

-- ---------------------------------------------------------------- products
alter table public.products drop constraint products_category_check;
alter table public.products add constraint products_category_check
  check (category in ('loans_rent', 'phones_laptops', 'solar_power', 'cars', 'homes', 'business', 'credit_builder'));
alter table public.products drop constraint products_pricing_check;
alter table public.products add constraint products_pricing_check check (pricing in ('plan', 'loan', 'builder'));

alter table public.products
  add column reports_to_crc boolean not null default false,
  add column fee_amount numeric(14, 2) not null default 0 check (fee_amount >= 0);

alter table public.products drop constraint products_priced;
alter table public.products add constraint products_priced check (
  (pricing = 'plan' and amount is not null and monthly is not null and term_months is not null)
  or (pricing = 'loan' and min_amount is not null and max_amount >= min_amount
      and min_term is not null and max_term >= min_term and monthly_rate_pct is not null)
  or (pricing = 'builder' and amount is not null and monthly is not null and term_months is not null
      and monthly * term_months >= amount and reports_to_crc)
);
alter table public.products add constraint products_builder_category check (
  (pricing = 'builder') = (category = 'credit_builder')
);

-- Totals: a plan's deposit + monthly × term; a builder's monthly × term + fee.
alter table public.products drop column total_cost;
alter table public.products add column total_cost numeric(16, 2) generated always as (
  case when pricing = 'plan' then deposit + monthly * term_months
       when pricing = 'builder' then monthly * term_months + fee_amount end
) stored;

-- ---------------------------------------------------------------- waiting list
create table public.credit_builder_waitlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger set_updated_at before update on public.credit_builder_waitlist for each row execute function public.set_updated_at();
alter table public.credit_builder_waitlist enable row level security;
revoke all on public.credit_builder_waitlist from anon, authenticated;
grant select, delete on public.credit_builder_waitlist to authenticated;
grant insert (user_id) on public.credit_builder_waitlist to authenticated;
create policy "People see only their own rows" on public.credit_builder_waitlist for select to authenticated
  using (user_id = (select auth.uid()));
create policy "People join the list themselves" on public.credit_builder_waitlist for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "People leave the list themselves" on public.credit_builder_waitlist for delete to authenticated
  using (user_id = (select auth.uid()));

-- Tells everyone on the list who hasn't been told yet. Administrators only. Returns how many.
create or replace function public.staff_notify_waitlist(p_staff_user_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  r text := public.staff_role(p_staff_user_id);
  n integer;
begin
  if r is distinct from 'administrator' then
    raise exception 'Only administrators can do this' using errcode = 'insufficient_privilege';
  end if;
  if not exists (
    select 1 from public.products p join public.partners pa on pa.id = p.partner_id
    where p.pricing = 'builder' and p.active and pa.status = 'active'
  ) then
    raise exception 'No credit builder from a real partner is live yet' using errcode = 'check_violation';
  end if;
  insert into public.notifications (user_id, type, title, body)
    select user_id, 'system', 'A credit builder is ready', 'Open Build in Cashara to see it.'
    from public.credit_builder_waitlist where notified_at is null;
  get diagnostics n = row_count;
  update public.credit_builder_waitlist set notified_at = now() where notified_at is null;
  insert into public.audit_log (actor, actor_role, action, target_table, target_id)
    values (p_staff_user_id::text, r, 'notify_waitlist', 'credit_builder_waitlist', null);
  return n;
end;
$$;
revoke all on function public.staff_notify_waitlist(uuid) from public, anon, authenticated, service_role;
grant execute on function public.staff_notify_waitlist(uuid) to service_role;

-- ---------------------------------------------------------------- examples
-- EXAMPLE credit builder, and the example starter plans marked as reporting to CRC, so the
-- Build tab can be tried on test builds. Never shown on the live app.
insert into public.products (id, partner_id, category, name, description, pricing, amount, deposit, monthly, term_months,
                             fee_amount, reports_to_crc, rules, apply_url, active, is_example) values
  ('b0000000-0000-4000-8000-000000000010', 'a0000000-0000-4000-8000-00000000000a', 'credit_builder', 'Credit builder',
   '₦60,000 held for you in a locked account. Pay ₦5,500 a month for a year; you get the ₦60,000 back at the end.',
   'builder', 60000, 0, 5500, 12, 0, true, '{}', '/offers/example-lender?ref={ref}', true, true)
  on conflict (id) do nothing;
update public.products set reports_to_crc = true
  where id in ('b0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000006');
