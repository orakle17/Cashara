-- How a lender charges interest on a loan product: "flat" on the full amount every month, or
-- "reducing" on what's still owed (the usual way for car loans and mortgages). Totals are
-- worked out the lender's way (src/domain/offers/cost.ts).
alter table public.products
  add column interest_method text not null default 'flat' check (interest_method in ('flat', 'reducing'));

-- The example car and home loans work the way such lenders usually do.
update public.products set interest_method = 'reducing'
  where id in ('b0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000008');
-- The example home loan lends over up to 20 years, as home lenders do.
update public.products set max_term = 240
  where id = 'b0000000-0000-4000-8000-000000000008';
