-- Milestone 6: settings and privacy.
-- * People withdraw consents only through withdraw_consent(), so the dispute rule holds:
--   a dispute consent can be withdrawn (with its dispute) until the dispute goes to CRC.
-- * prepare_account_deletion() runs just before the server deletes the person's sign-in
--   account. The database then removes their rows (on delete cascade) and keeps consent
--   records with the person removed (on delete set null).

-- ---------------------------------------------------------------- withdrawing a consent
revoke update on public.consents from authenticated;
drop policy "People withdraw their own consents" on public.consents;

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
  update public.consents set withdrawn_at = now() where id = c.id;
end;
$$;

-- ---------------------------------------------------------------- deleting an account
-- Called by the server (service role) after the person confirmed with a fresh text code.
create or replace function public.prepare_account_deletion(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  d record;
  person_phone text;
begin
  -- Disputes not yet sent to CRC are withdrawn, with their consents.
  for d in
    select id, consent_id from public.disputes
    where user_id = p_user_id and status in ('submitted', 'preparing_letter')
  loop
    update public.disputes set status = 'withdrawn' where id = d.id;
    update public.consents set withdrawn_at = now() where id = d.consent_id and withdrawn_at is null;
  end loop;
  -- Every other consent still current is withdrawn: nothing more happens on it.
  update public.consents set withdrawn_at = now() where user_id = p_user_id and withdrawn_at is null;
  -- "This isn't right" notes can hold personal words; they go too.
  delete from public.tip_feedback where user_id = p_user_id;
  -- Test texts sent to their number.
  select p.phone into person_phone from public.profiles p where p.user_id = p_user_id;
  if person_phone is not null then
    delete from public.example_sms_inbox s where s.phone = person_phone;
  end if;
  insert into public.audit_log (actor, actor_role, action, target_table, target_id)
    values ('person', 'system', 'delete_account', 'auth.users', p_user_id);
end;
$$;

revoke all on function public.withdraw_consent(uuid) from public, anon, authenticated, service_role;
revoke all on function public.prepare_account_deletion(uuid) from public, anon, authenticated, service_role;
grant execute on function public.withdraw_consent(uuid) to authenticated;
grant execute on function public.prepare_account_deletion(uuid) to service_role;

-- Downloads of a person's data are recorded too.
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
  insert into public.audit_log (actor, actor_role, action, target_table, target_id)
    values ('person', 'system', 'download_own_data', 'auth.users', auth.uid());
end;
$$;
revoke all on function public.log_data_download() from public, anon, authenticated, service_role;
grant execute on function public.log_data_download() to authenticated;
