-- The identity number is a setting (BVN or NIN) until it is confirmed before launch.
-- See docs/SPEC.md → Must be confirmed before launch.

alter table public.identity_checks rename column bvn_hash to id_hash;
alter table public.identity_checks rename column bvn_last4 to id_last4;
alter table public.identity_checks
  add column id_type text not null default 'bvn' check (id_type in ('bvn', 'nin'));
alter table public.identity_checks alter column id_type drop default;

comment on column public.identity_checks.id_hash is
  'Keyed hash (HMAC-SHA256 with a secret pepper) of the BVN or NIN. Never the full number.';
comment on column public.identity_checks.id_last4 is 'Last 4 digits only, for showing "ending 6789".';

-- One account per identity number, without storing the number.
create unique index identity_checks_one_account_per_number
  on public.identity_checks (id_type, id_hash) where status = 'verified';
