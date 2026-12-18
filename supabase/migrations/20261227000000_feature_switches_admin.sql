-- Milestone 14: partner features are switched on and off in Team admin, not in Vercel.
-- * feature_switches (from the first migration) becomes the one place the app reads them.
-- * staff_set_feature(): administrators only, with a short reason, written to audit_log.
--   Premium and payments can't be switched on: they aren't built yet.
-- * Whether a feature may go on while its service is still the mock (never on the live app)
--   is checked by the app, which knows the providers.
-- New databases (the live one) keep every switch off until a partner signs.

alter table public.feature_switches
  add column updated_by uuid references public.staff_members (id) on delete set null;

alter table public.feature_switches enable row level security;
revoke all on public.feature_switches from anon, authenticated;

-- Every change, with who made it and why. Never edited or deleted by hand.
create table public.feature_switch_changes (
  id uuid primary key default gen_random_uuid(),
  key text not null,
  enabled boolean not null,
  note text not null,
  changed_by uuid references public.staff_members (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger set_updated_at before update on public.feature_switch_changes for each row execute function public.set_updated_at();
create trigger forbid_change before update or delete on public.feature_switch_changes for each row execute function public.forbid_change();
alter table public.feature_switch_changes enable row level security;
revoke all on public.feature_switch_changes from anon, authenticated;

create or replace function public.staff_set_feature(
  p_staff_user_id uuid,
  p_key text,
  p_enabled boolean,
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
  reason text := btrim(coalesce(p_note, ''));
begin
  if r is distinct from 'administrator' then
    raise exception 'Only administrators can switch features' using errcode = 'insufficient_privilege';
  end if;
  if char_length(reason) not between 3 and 200 then
    raise exception 'Say why, in 3 to 200 characters' using errcode = 'check_violation';
  end if;
  if p_key = 'payments' and p_enabled then
    raise exception 'Premium and payments aren''t built yet' using errcode = 'check_violation';
  end if;
  update public.feature_switches
    set enabled = p_enabled, note = reason, updated_by = sid
    where key = p_key;
  if not found then
    raise exception 'No such feature' using errcode = 'no_data_found';
  end if;
  insert into public.feature_switch_changes (key, enabled, note, changed_by)
    values (p_key, p_enabled, reason, sid);
  insert into public.audit_log (actor, actor_role, action, target_table, target_id)
    values (p_staff_user_id::text, r, case when p_enabled then 'feature_on_' else 'feature_off_' end || p_key,
            'feature_switches', null);
end;
$$;
revoke all on function public.staff_set_feature(uuid, text, boolean, text) from public, anon, authenticated, service_role;
grant execute on function public.staff_set_feature(uuid, text, boolean, text) to service_role;
