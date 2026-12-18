-- Checks for the initial schema. Each block fails the run (SQLSTATE TFAIL) if a rule is broken.
\set ON_ERROR_STOP on
\set QUIET on

-- Test data, created as the database owner (like the server's service role).
insert into auth.users (id) values
  ('00000000-0000-0000-0000-00000000000a'),
  ('00000000-0000-0000-0000-00000000000b');

insert into public.partners (id, name, type, status, is_example) values
  ('10000000-0000-0000-0000-000000000001', 'Lender A (example)', 'lender', 'example', true),
  ('10000000-0000-0000-0000-000000000002', 'Bank B (example)', 'bank', 'example', true);
insert into public.products (id, partner_id, category, name, amount, deposit, monthly, term_months, active, is_example) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'loans_rent', 'Rent loan', 1200000, 0, 142000, 12, true, true),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', 'phones_laptops', 'Phone plan', 250000, 50000, 38000, 6, true, true);

insert into public.consents (id, user_id, type, wording_version, wording_text, granted_at) values
  ('30000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'credit_report_pull', 'v0', 'Placeholder wording', '2026-12-01T07:00:00Z'),
  ('30000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', 'credit_report_pull', 'v0', 'Placeholder wording', '2026-12-01T07:00:00Z');
insert into public.consents (id, user_id, type, partner_id, wording_version, wording_text, granted_at) values
  ('30000000-0000-0000-0000-0000000000aa', '00000000-0000-0000-0000-00000000000a', 'partner_referral', '10000000-0000-0000-0000-000000000001', 'v0', 'Placeholder referral wording', '2026-12-01T07:00:00Z');

insert into public.credit_reports (id, user_id, bureau, file_status, pulled_at, score, score_band, raw_report_encrypted, consent_id) values
  ('40000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'CRC', 'found', '2026-12-01T08:00:00Z', 612, 'fair', '\xdeadbeef', '30000000-0000-0000-0000-00000000000a'),
  ('40000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', 'CRC', 'no_file', '2026-12-01T08:00:00Z', null, null, null, '30000000-0000-0000-0000-00000000000b');
insert into public.report_accounts (user_id, report_id, account_type, lender_name, status, balance, original_amount, monthly_history) values
  ('00000000-0000-0000-0000-00000000000a', '40000000-0000-0000-0000-00000000000a', 'phone_financing', 'Lender A (example)', 'open', 42000, 120000, array['on_time', 'late']);
insert into public.audit_log (actor, actor_role, action, target_table) values ('test', 'system', 'seed', 'profiles');

-- ---------------------------------------------------------------- database rules (as owner)
do $$ begin
  if (select total_cost from public.products where id = '20000000-0000-0000-0000-000000000002') <> 278000 then
    raise exception 'product total should be deposit + monthly x term' using errcode = 'TFAIL';
  end if;
end $$;

do $$ begin
  begin
    insert into public.identity_checks (user_id, provider, status, id_type, id_hash, id_last4)
      values ('00000000-0000-0000-0000-00000000000a', 'mock', 'verified', 'bvn', '22123456789', '6789');
    raise exception 'a raw BVN was accepted as a hash' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    insert into public.identity_checks (user_id, provider, status, id_type, id_hash, id_last4)
      values ('00000000-0000-0000-0000-00000000000a', 'mock', 'verified', 'nin', repeat('a', 64), '123456');
    raise exception 'more than 4 BVN digits were accepted' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    insert into public.identity_checks (user_id, provider, status, id_type, id_hash, id_last4)
      values ('00000000-0000-0000-0000-00000000000a', 'mock', 'verified', 'passport', repeat('a', 64), '6789');
    raise exception 'an identity type other than BVN or NIN was accepted' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  -- The same verified number can't be used for a second account.
  insert into public.identity_checks (user_id, provider, status, id_type, id_hash, id_last4)
    values ('00000000-0000-0000-0000-00000000000a', 'mock', 'verified', 'nin', repeat('b', 64), '6789');
  begin
    insert into public.identity_checks (user_id, provider, status, id_type, id_hash, id_last4)
      values ('00000000-0000-0000-0000-00000000000b', 'mock', 'verified', 'nin', repeat('b', 64), '6789');
    raise exception 'one identity number was verified for two accounts' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;

do $$ begin
  begin
    insert into public.profiles (user_id, phone) values ('00000000-0000-0000-0000-00000000000a', '08031234567');
    raise exception 'a phone not in +234 form was accepted' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;

-- A report can't be stored without a current pull consent from the same person.
do $$ begin
  begin
    insert into public.credit_reports (user_id, bureau, file_status, score, score_band, consent_id)
      values ('00000000-0000-0000-0000-00000000000a', 'CRC', 'found', 600, 'fair', '30000000-0000-0000-0000-00000000000b');
    raise exception 'a report was stored with someone else''s consent' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    insert into public.credit_reports (user_id, bureau, file_status, score, score_band, consent_id)
      values ('00000000-0000-0000-0000-00000000000a', 'CRC', 'found', 600, 'fair', '30000000-0000-0000-0000-0000000000aa');
    raise exception 'a report was stored with a referral consent' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    insert into public.credit_reports (user_id, bureau, file_status, pulled_at, score, score_band, consent_id)
      values ('00000000-0000-0000-0000-00000000000a', 'CRC', 'found', '2026-11-01T00:00:00Z', 600, 'fair', '30000000-0000-0000-0000-00000000000a');
    raise exception 'a report pulled before the consent was given was stored' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;

-- A referral needs a consent naming that partner.
do $$ begin
  begin
    insert into public.referrals (user_id, product_id, consent_id)
      values ('00000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-0000000000aa');
    raise exception 'a referral went to a partner the consent didn''t name' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  insert into public.referrals (user_id, product_id, consent_id)
    values ('00000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-0000000000aa');
end $$;

-- The audit log and consents can't be deleted, even by the owner.
do $$ begin
  begin
    update public.audit_log set action = 'changed';
    raise exception 'the audit log was edited' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    delete from public.consents where id = '30000000-0000-0000-0000-00000000000b';
    raise exception 'a consent was deleted' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;

-- ---------------------------------------------------------------- as person A
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a"}', false) \g /dev/null

do $$ begin
  if (select count(*) from public.credit_reports) <> 1 then
    raise exception 'A should see exactly their own report' using errcode = 'TFAIL';
  end if;
  if (select count(*) from public.consents) <> 2 then
    raise exception 'A should see exactly their own 2 consents' using errcode = 'TFAIL';
  end if;
  if (select count(*) from public.report_accounts) <> 1 then
    raise exception 'A should see their own account' using errcode = 'TFAIL';
  end if;
  -- 2 test products plus the 10 seeded example products.
  if (select count(*) from public.products) <> 12 then
    raise exception 'A should see the active products' using errcode = 'TFAIL';
  end if;
end $$;

do $$ begin
  begin
    perform raw_report_encrypted from public.credit_reports;
    raise exception 'A could read the encrypted raw report' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    perform 1 from public.audit_log;
    raise exception 'A could read the audit log' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    perform 1 from public.feature_switches;
    raise exception 'A could read the feature switches' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;

-- A can give their own consent but not one for B.
insert into public.consents (user_id, type, wording_version, wording_text)
  values ('00000000-0000-0000-0000-00000000000a', 'marketing', 'v0', 'Placeholder marketing wording');
do $$ begin
  begin
    insert into public.consents (user_id, type, wording_version, wording_text)
      values ('00000000-0000-0000-0000-00000000000b', 'marketing', 'v0', 'Sneaky');
    raise exception 'A gave a consent for B' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;

-- A can withdraw a consent (only through withdraw_consent), never edit its wording, and
-- can't withdraw twice.
do $$ begin
  begin
    update public.consents set withdrawn_at = now() where type = 'marketing';
    if found then raise exception 'A changed a consent directly' using errcode = 'TFAIL'; end if;
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    perform public.withdraw_consent('30000000-0000-0000-0000-00000000000b');
    raise exception 'A withdrew B''s consent' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  perform public.withdraw_consent((select id from public.consents where type = 'marketing'));
end $$;
do $$ begin
  if (select count(*) from public.consents where type = 'marketing' and withdrawn_at is not null) <> 1 then
    raise exception 'withdrawing a consent didn''t work' using errcode = 'TFAIL';
  end if;
  begin
    update public.consents set wording_text = 'Changed' where id = '30000000-0000-0000-0000-00000000000a';
    raise exception 'A edited a consent''s wording' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    perform public.withdraw_consent((select id from public.consents where type = 'marketing'));
    raise exception 'a withdrawn consent was withdrawn again' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;

-- A can't write their own credit report (only the server can).
do $$ begin
  begin
    insert into public.credit_reports (user_id, bureau, file_status, score, score_band, consent_id)
      values ('00000000-0000-0000-0000-00000000000a', 'CRC', 'found', 850, 'great', '30000000-0000-0000-0000-00000000000a');
    raise exception 'A wrote their own credit report' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;

-- A manages their own goal and profile.
insert into public.goals (user_id, category) values ('00000000-0000-0000-0000-00000000000a', 'loans_rent');
insert into public.profiles (user_id, full_name, phone) values ('00000000-0000-0000-0000-00000000000a', 'Example A', '+2348031234567');

-- ---------------------------------------------------------------- as person B
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b"}', false) \g /dev/null
do $$ begin
  if (select count(*) from public.credit_reports where user_id = '00000000-0000-0000-0000-00000000000a') <> 0
     or (select count(*) from public.goals) <> 0
     or (select count(*) from public.profiles) <> 0
     or (select count(*) from public.referrals) <> 0 then
    raise exception 'B could see A''s rows' using errcode = 'TFAIL';
  end if;
  update public.profiles set full_name = 'Changed by B';
end $$;

-- The example inbox (mock texts with sign-in codes) is server-only.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b"}', false) \g /dev/null
do $$ begin
  begin
    perform 1 from public.example_sms_inbox;
    raise exception 'a signed-in person could read the example inbox' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;

-- Tips: templates are seeded; feedback must be about your own tip.
reset role;
do $$ begin
  if (select count(*) from public.tip_templates where active) <> 6 then
    raise exception 'expected 6 active draft tip templates' using errcode = 'TFAIL';
  end if;
end $$;
insert into public.tip_sets (id, user_id, rules_version) values ('50000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'rules-v1');
insert into public.tips (id, user_id, tip_set_id, sort_order, title, detail, finding_key, finding_type)
  values ('60000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', '50000000-0000-0000-0000-00000000000a', 0, 'T', 'D', 'k', 'no_credit_history');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b"}', false) \g /dev/null
do $$ begin
  if (select count(*) from public.tips) <> 0 then
    raise exception 'B could see A''s tips' using errcode = 'TFAIL';
  end if;
  begin
    insert into public.tip_feedback (user_id, tip_id, note) values ('00000000-0000-0000-0000-00000000000b', '60000000-0000-0000-0000-00000000000a', 'x');
    raise exception 'B sent feedback about A''s tip' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a"}', false) \g /dev/null
insert into public.tip_feedback (user_id, tip_id, note) values ('00000000-0000-0000-0000-00000000000a', '60000000-0000-0000-0000-00000000000a', 'This lender is wrong');

-- ---------------------------------------------------------------- disputes
reset role;
insert into auth.users (id) values
  ('00000000-0000-0000-0000-00000000000c'),
  ('00000000-0000-0000-0000-00000000000d');
insert into public.staff_members (user_id, display_name, role) values
  ('00000000-0000-0000-0000-00000000000c', 'Support (example)', 'support'),
  ('00000000-0000-0000-0000-00000000000d', 'Reviewer (example)', 'reviewer');
insert into public.report_accounts (id, user_id, report_id, account_type, lender_name, status, balance, original_amount, monthly_history) values
  ('70000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', '40000000-0000-0000-0000-00000000000a', 'personal_loan', 'Lender C (example)', 'open', 90000, 150000, array['on_time']),
  ('70000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-00000000000a', '40000000-0000-0000-0000-00000000000a', 'rent_loan', 'Lender D (example)', 'open', 10000, 50000, array['on_time']),
  ('70000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', '40000000-0000-0000-0000-00000000000a', 'personal_loan', 'Lender C (example)', 'open', 1, 1, array['on_time']);
insert into public.report_enquiries (id, user_id, report_id, lender_name, enquiry_date, purpose) values
  ('71000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', '40000000-0000-0000-0000-00000000000a', 'Lender E (example)', '2026-11-01', 'loan_application');

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a"}', false) \g /dev/null
do $$
declare
  d uuid;
begin
  begin
    insert into public.disputes (user_id, report_account_id, reason) values ('00000000-0000-0000-0000-00000000000a', '70000000-0000-0000-0000-00000000000a', 'not_mine');
    raise exception 'A wrote a dispute directly, skipping the consent' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    perform public.raise_dispute('70000000-0000-0000-0000-00000000000b', null, 'not_mine', null, 'v0', 'Draft', null, null);
    raise exception 'A disputed B''s record' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    perform public.raise_dispute(null, '71000000-0000-0000-0000-00000000000a', 'wrong_balance', null, 'v0', 'Draft', null, null);
    raise exception 'a lender search was disputed for its balance' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    perform public.raise_dispute('70000000-0000-0000-0000-00000000000a', '71000000-0000-0000-0000-00000000000a', 'not_mine', null, 'v0', 'Draft', null, null);
    raise exception 'one dispute named two records' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;

  d := public.raise_dispute('70000000-0000-0000-0000-00000000000a', null, 'not_mine', '  I never borrowed from them  ', 'dispute-v0-draft', 'Send this dispute to CRC', '127.0.0.1', 'test');
  if (select count(*) from public.disputes where id = d and status = 'submitted' and user_note = 'I never borrowed from them') <> 1
     or (select count(*) from public.dispute_events where dispute_id = d) <> 1
     or (select type from public.consents c join public.disputes x on x.consent_id = c.id where x.id = d) <> 'dispute_to_crc' then
    raise exception 'raising a dispute should save it, its first step and its consent' using errcode = 'TFAIL';
  end if;
  begin
    perform public.raise_dispute('70000000-0000-0000-0000-00000000000a', null, 'wrong_balance', null, 'v0', 'Draft', null, null);
    raise exception 'two open disputes about one record' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    update public.disputes set status = 'resolved_corrected' where id = d;
    if found then raise exception 'A changed their dispute''s step' using errcode = 'TFAIL'; end if;
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    perform public.staff_update_dispute('00000000-0000-0000-0000-00000000000c', d, 'resolved_corrected', null, null);
    raise exception 'a person ran a team-only function' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    perform 1 from public.dispute_notes;
    raise exception 'a person could read team notes' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    perform 1 from public.staff_members;
    raise exception 'a person could read the team list' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;

  -- A search A says they didn't apply for; then withdrawn.
  d := public.raise_dispute(null, '71000000-0000-0000-0000-00000000000a', 'not_mine', null, 'v0', 'Draft', null, null);
  perform public.withdraw_dispute(d);
  if (select status from public.disputes where id = d) <> 'withdrawn'
     or (select c.withdrawn_at from public.consents c join public.disputes x on x.consent_id = c.id where x.id = d) is null then
    raise exception 'withdrawing should stop the dispute and its consent' using errcode = 'TFAIL';
  end if;

  perform public.raise_dispute('70000000-0000-0000-0000-0000000000a2', null, 'wrong_balance', null, 'v0', 'Draft', null, null);
end $$;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b"}', false) \g /dev/null
do $$ begin
  if (select count(*) from public.disputes) <> 0 or (select count(*) from public.dispute_events) <> 0 then
    raise exception 'B could see A''s disputes' using errcode = 'TFAIL';
  end if;
  begin
    perform public.withdraw_dispute((select id from public.disputes limit 1));
    perform public.withdraw_dispute('00000000-0000-0000-0000-000000000000');
    raise exception 'B withdrew a dispute that isn''t theirs' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;

-- The team, through the server (service role).
reset role;
set role service_role;
do $$
declare
  d uuid := (select id from public.disputes where report_account_id = '70000000-0000-0000-0000-00000000000a');
  w uuid := (select id from public.disputes where report_enquiry_id = '71000000-0000-0000-0000-00000000000a');
  d2 uuid := (select id from public.disputes where report_account_id = '70000000-0000-0000-0000-0000000000a2');
  c uuid := '00000000-0000-0000-0000-00000000000c';
begin
  begin
    perform public.staff_update_dispute('00000000-0000-0000-0000-00000000000d', d, 'preparing_letter', null, null);
    raise exception 'a reviewer changed a dispute' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    perform public.staff_update_dispute('00000000-0000-0000-0000-00000000000a', d, 'preparing_letter', null, null);
    raise exception 'someone outside the team changed a dispute' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    perform public.staff_update_dispute(c, d, 'sent_to_bureau', null, null);
    raise exception 'a dispute skipped a step' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    perform public.staff_update_dispute(c, d, 'withdrawn', null, null);
    raise exception 'the team withdrew a person''s dispute' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    perform public.staff_update_dispute(c, w, 'preparing_letter', null, null);
    raise exception 'a withdrawn dispute was picked up again' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;

  perform public.staff_update_dispute(c, d, 'preparing_letter', 'We''re writing to CRC for you.', null);
  perform public.staff_update_dispute(c, d, 'sent_to_bureau', null, 'EXAMPLE-CRC-1');
  perform public.staff_update_dispute(c, d, 'resolved_corrected', null, null);
  if (select count(*) from public.dispute_events where dispute_id = d) <> 4
     or (select count(*) from public.notifications where type = 'dispute_update') <> 3
     or (select resolved_at from public.disputes where id = d) is null
     or (select bureau_reference from public.disputes where id = d) <> 'EXAMPLE-CRC-1'
     or (select count(*) from public.audit_log where target_id = d and action = 'update_dispute') <> 3 then
    raise exception 'each step should add a step for the person, a notification and an audit row' using errcode = 'TFAIL';
  end if;

  -- No sending to CRC once the person withdrew their consent.
  perform public.staff_update_dispute(c, d2, 'preparing_letter', null, null);
  update public.consents set withdrawn_at = now() where id = (select consent_id from public.disputes where id = d2);
  begin
    perform public.staff_update_dispute(c, d2, 'sent_to_bureau', null, null);
    raise exception 'a dispute went to CRC without a current consent' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;

  perform public.staff_add_dispute_note(c, d, 'Called CRC.');
  begin
    perform public.staff_add_dispute_note('00000000-0000-0000-0000-00000000000d', d, 'Reviewer note');
    raise exception 'a reviewer added a note' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    update public.dispute_notes set note = 'Edited';
    raise exception 'a team note was edited' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    perform public.staff_log_view('00000000-0000-0000-0000-00000000000a', 'disputes', d);
    raise exception 'someone outside the team was logged as viewing' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  perform public.staff_log_view('00000000-0000-0000-0000-00000000000d', 'disputes', d);
end $$;

reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a"}', false) \g /dev/null
do $$ begin
  if (select count(*) from public.dispute_events where message = 'We''re writing to CRC for you.') <> 1 then
    raise exception 'A should see the team''s message' using errcode = 'TFAIL';
  end if;
  begin
    perform public.withdraw_dispute((select id from public.disputes where status = 'resolved_corrected'));
    raise exception 'A withdrew a finished dispute' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;

-- ---------------------------------------------------------------- privacy
-- Withdrawing a dispute's consent withdraws the dispute too, but not once it's with CRC.
reset role;
insert into public.report_accounts (id, user_id, report_id, account_type, lender_name, status, balance, original_amount, monthly_history) values
  ('70000000-0000-0000-0000-0000000000a3', '00000000-0000-0000-0000-00000000000a', '40000000-0000-0000-0000-00000000000a', 'car_loan', 'Lender F (example)', 'open', 1, 1, array['on_time']);
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a"}', false) \g /dev/null
do $$
declare
  d uuid;
begin
  d := public.raise_dispute('70000000-0000-0000-0000-0000000000a3', null, 'not_mine', null, 'v0', 'Draft', null, null);
  perform public.withdraw_consent((select consent_id from public.disputes where id = d));
  if (select status from public.disputes where id = d) <> 'withdrawn'
     or (select count(*) from public.dispute_events where dispute_id = d and status = 'withdrawn') <> 1 then
    raise exception 'withdrawing a dispute consent should withdraw the dispute' using errcode = 'TFAIL';
  end if;
  begin
    perform public.withdraw_consent((select consent_id from public.disputes where status = 'resolved_corrected'));
    raise exception 'a consent for a dispute already with CRC was withdrawn' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  perform public.log_data_download();
  begin
    perform public.prepare_account_deletion('00000000-0000-0000-0000-00000000000b');
    raise exception 'a person ran the account deletion step' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;
reset role;
do $$ begin
  if (select count(*) from public.audit_log where action = 'download_own_data' and target_id = '00000000-0000-0000-0000-00000000000a') <> 1 then
    raise exception 'a data download should be in the audit log' using errcode = 'TFAIL';
  end if;
end $$;
set role anon;
do $$ begin
  begin
    perform public.log_data_download();
    raise exception 'someone signed out logged a download' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;
reset role;

-- ---------------------------------------------------------------- pilot import
reset role;
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000e'), ('00000000-0000-0000-0000-00000000000f');
insert into public.staff_members (user_id, display_name, role) values
  ('00000000-0000-0000-0000-00000000000f', 'Admin (example)', 'administrator');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000e"}', false) \g /dev/null
do $$
declare
  u uuid;
begin
  begin
    perform public.start_pilot_upload('Example E', '[{"path":"00000000-0000-0000-0000-00000000000b/x.bin","type":"application/pdf","size":10}]', 'v0', 'Draft', null, null);
    raise exception 'E shared a file stored under B' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  u := public.start_pilot_upload('Example E', '[{"path":"00000000-0000-0000-0000-00000000000e/x.bin","type":"application/pdf","size":10}]', 'pilot-v0-draft', 'Draft', null, null);
  if (select status from public.pilot_uploads where id = u) <> 'waiting'
     or (select count(*) from public.consents where type = 'pilot_report_share') <> 1 then
    raise exception 'sharing a report should save the upload and its consent' using errcode = 'TFAIL';
  end if;
  begin
    perform public.start_pilot_upload('Example E', '[{"path":"00000000-0000-0000-0000-00000000000e/y.bin","type":"application/pdf","size":10}]', 'v0', 'Draft', null, null);
    raise exception 'E had two uploads in progress' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    perform entry from public.pilot_uploads;
    raise exception 'a person could read the team''s entry' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    perform public.staff_save_pilot_entry('00000000-0000-0000-0000-00000000000c', u, '{}', true);
    raise exception 'a person ran a team-only function' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b"}', false) \g /dev/null
do $$ begin
  if (select count(*) from public.pilot_uploads) <> 0 then
    raise exception 'B could see E''s upload' using errcode = 'TFAIL';
  end if;
end $$;

reset role;
set role service_role;
do $$
declare
  u uuid := (select id from public.pilot_uploads where user_id = '00000000-0000-0000-0000-00000000000e');
  c uuid := '00000000-0000-0000-0000-00000000000c';
  f uuid := '00000000-0000-0000-0000-00000000000f';
  rep uuid;
  other_consent uuid;
begin
  begin
    perform public.staff_save_pilot_entry('00000000-0000-0000-0000-00000000000d', u, '{"score":600}', false);
    raise exception 'a reviewer entered a report' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  perform public.staff_save_pilot_entry(c, u, '{"score":600}', false);
  perform public.staff_save_pilot_entry(c, u, '{"score":601}', true);
  if (select status from public.pilot_uploads where id = u) <> 'checking' then
    raise exception 'submitting should send the entry for checking' using errcode = 'TFAIL';
  end if;
  begin
    perform public.staff_save_pilot_entry(c, u, '{"score":999}', false);
    raise exception 'an entry was changed while being checked' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;

  -- The server saves the report from the entry, linked to the pilot consent.
  insert into public.credit_reports (user_id, bureau, file_status, pulled_at, score, score_band, consent_id, source)
    values ('00000000-0000-0000-0000-00000000000e', 'CRC', 'found', '2026-11-01T00:00:00Z', 601, 'fair',
            (select consent_id from public.pilot_uploads where id = u), 'pilot_import')
    returning id into rep;
  begin
    perform public.staff_publish_pilot(c, u, rep);
    raise exception 'the person who entered a report also published it' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    perform public.staff_publish_pilot(f, u, '40000000-0000-0000-0000-00000000000b');
    raise exception 'someone else''s report was published for E' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  perform public.staff_publish_pilot(f, u, rep);
  if (select status from public.pilot_uploads where id = u) <> 'published'
     or (select count(*) from public.notifications where user_id = '00000000-0000-0000-0000-00000000000e' and type = 'report_change') <> 1
     or (select count(*) from public.audit_log where target_id = u) <> 3 then
    raise exception 'publishing should mark it, tell the person and be logged' using errcode = 'TFAIL';
  end if;
  begin
    update public.pilot_uploads set status = 'published', checked_by = entered_by where id = u;
    raise exception 'a report was marked checked by the person who entered it' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;

  -- A shared report can't use a report-pull consent, and a pull can't use a pilot consent.
  insert into public.consents (id, user_id, type, wording_version, wording_text)
    values ('30000000-0000-0000-0000-0000000000ee', '00000000-0000-0000-0000-00000000000e', 'credit_report_pull', 'v0', 'Draft')
    returning id into other_consent;
  begin
    insert into public.credit_reports (user_id, bureau, file_status, pulled_at, score, score_band, consent_id, source)
      values ('00000000-0000-0000-0000-00000000000e', 'CRC', 'found', now(), 600, 'fair', other_consent, 'pilot_import');
    raise exception 'a shared report used a report-pull consent' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    insert into public.credit_reports (user_id, bureau, file_status, pulled_at, score, score_band, consent_id, source)
      values ('00000000-0000-0000-0000-00000000000e', 'CRC', 'found', now(), 600, 'fair', (select consent_id from public.pilot_uploads where id = u), 'bureau');
    raise exception 'a CRC pull used a pilot consent' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;

-- A second upload: the team asks for a new file; then E withdraws the consent.
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000e"}', false) \g /dev/null
select public.start_pilot_upload('Example E', '[{"path":"00000000-0000-0000-0000-00000000000e/z.bin","type":"image/jpeg","size":10}]', 'v0', 'Draft', null, null) \g /dev/null
reset role;
set role service_role;
do $$
declare
  u uuid := (select id from public.pilot_uploads where user_id = '00000000-0000-0000-0000-00000000000e' and status = 'waiting');
begin
  begin
    perform public.staff_return_pilot('00000000-0000-0000-0000-00000000000c', u, 'needs_new_file', ' ');
    raise exception 'asked for a new file without saying why' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  perform public.staff_return_pilot('00000000-0000-0000-0000-00000000000c', u, 'needs_new_file', 'The photo is blurry. Please take it again in good light.');
end $$;
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000e"}', false) \g /dev/null
do $$ begin
  if (select message from public.pilot_uploads where status = 'needs_new_file') not like 'The photo is blurry%' then
    raise exception 'E should see why a new file is needed' using errcode = 'TFAIL';
  end if;
  perform public.withdraw_consent((select c.id from public.consents c where c.type = 'pilot_report_share' and c.withdrawn_at is null order by c.granted_at desc limit 1));
  if (select count(*) from public.pilot_uploads where status = 'withdrawn') <> 1 then
    raise exception 'withdrawing the consent should stop an unfinished upload' using errcode = 'TFAIL';
  end if;
end $$;
reset role;

-- ---------------------------------------------------------------- launch readiness
reset role;
set role service_role;
do $$ begin
  begin
    perform public.staff_set_launch_item('00000000-0000-0000-0000-00000000000c', 'lawyer.igree', true, 'Lawyer emailed');
    raise exception 'a support member confirmed a launch item' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  perform public.staff_set_launch_item('00000000-0000-0000-0000-00000000000f', 'lawyer.igree', true, 'Lawyer emailed on 2 January');
  perform public.staff_set_launch_item('00000000-0000-0000-0000-00000000000f', 'crc.agreement', true, 'Signed');
  perform public.staff_set_launch_item('00000000-0000-0000-0000-00000000000f', 'crc.agreement', false, 'Not yet');
  if (select count(*) from public.launch_confirmations) <> 1
     or (select count(*) from public.audit_log where target_table = 'launch_confirmations') <> 3 then
    raise exception 'confirming and unconfirming should be saved and logged' using errcode = 'TFAIL';
  end if;
end $$;
reset role;

-- Feature switches: administrators only, with a reason; premium can't go on; every change kept.
set role service_role;
do $$ begin
  begin
    perform public.staff_set_feature('00000000-0000-0000-0000-00000000000c', 'offers', true, 'Partner signed');
    raise exception 'a support member switched a feature' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    perform public.staff_set_feature('00000000-0000-0000-0000-00000000000f', 'offers', true, ' ');
    raise exception 'a feature was switched with no reason' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    perform public.staff_set_feature('00000000-0000-0000-0000-00000000000f', 'payments', true, 'Trying premium');
    raise exception 'premium was switched on before it was built' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    perform public.staff_set_feature('00000000-0000-0000-0000-00000000000f', 'crypto', true, 'Not a feature');
    raise exception 'an unknown feature was switched' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  perform public.staff_set_feature('00000000-0000-0000-0000-00000000000f', 'offers', true, 'Example partner for testing');
  perform public.staff_set_feature('00000000-0000-0000-0000-00000000000f', 'offers', false, 'Paused for checks');
  if (select enabled from public.feature_switches where key = 'offers')
     or (select note from public.feature_switches where key = 'offers') <> 'Paused for checks'
     or (select count(*) from public.feature_switch_changes) <> 2
     or (select count(*) from public.audit_log where target_table = 'feature_switches') <> 2 then
    raise exception 'switching should be saved, kept in the history and logged' using errcode = 'TFAIL';
  end if;
end $$;
reset role;
do $$ begin
  begin
    delete from public.feature_switch_changes;
    raise exception 'the switch history was deleted' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b"}', false) \g /dev/null
do $$ begin
  begin
    perform 1 from public.feature_switches;
    raise exception 'a person could read the feature switches' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    perform public.staff_set_feature('00000000-0000-0000-0000-00000000000f', 'offers', true, 'Sneaky');
    raise exception 'a person switched a feature' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b"}', false) \g /dev/null
do $$ begin
  begin
    perform 1 from public.launch_confirmations;
    raise exception 'a person could read launch confirmations' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    perform public.apply_retention();
    raise exception 'a person ran the retention job' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  -- At most 10 downloads an hour.
  for i in 1..10 loop perform public.log_data_download(); end loop;
  begin
    perform public.log_data_download();
    raise exception 'an 11th download in an hour was allowed' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  -- At most 5 disputes a day.
  for i in 1..5 loop
    perform public.withdraw_dispute(public.raise_dispute('70000000-0000-0000-0000-00000000000b', null, 'not_mine', null, 'v0', 'Draft', null, null));
  end loop;
  begin
    perform public.raise_dispute('70000000-0000-0000-0000-00000000000b', null, 'not_mine', null, 'v0', 'Draft', null, null);
    raise exception 'a 6th dispute in a day was allowed' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;

-- Retention: nothing goes until a period is set; each person's newest report always stays.
reset role;
insert into public.example_sms_inbox (phone, body, created_at) values ('+2348000000000', 'old', now() - interval '3 days');
insert into public.credit_reports (id, user_id, bureau, file_status, pulled_at, score, score_band, consent_id, source)
  values ('40000000-0000-0000-0000-0000000000e0', '00000000-0000-0000-0000-00000000000e', 'CRC', 'found', '2025-06-01T11:00:00Z', 580, 'fair',
          (select consent_id from public.pilot_uploads where user_id = '00000000-0000-0000-0000-00000000000e' and status = 'published'), 'pilot_import');
insert into public.audit_log (actor, actor_role, action, target_table, at) values ('test', 'system', 'old', 'profiles', '2020-01-01');
set role service_role;
select public.apply_retention() \g /dev/null
reset role;
do $$ begin
  if (select count(*) from public.example_sms_inbox where body = 'old') <> 0 then
    raise exception 'old test texts should go' using errcode = 'TFAIL';
  end if;
  if (select count(*) from public.credit_reports where id = '40000000-0000-0000-0000-0000000000e0') <> 1
     or (select count(*) from public.audit_log where action = 'old') <> 1 then
    raise exception 'nothing should go before its retention period is set' using errcode = 'TFAIL';
  end if;
  begin
    delete from public.audit_log where action = 'old';
    raise exception 'the audit log was deleted by hand' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;
update public.app_settings set value = '1' where key = 'retention.credit_reports_months';
update public.app_settings set value = '1' where key = 'retention.audit_log_years';
set role service_role;
select public.apply_retention() \g /dev/null
reset role;
do $$ begin
  if (select count(*) from public.credit_reports where id = '40000000-0000-0000-0000-0000000000e0') <> 0 then
    raise exception 'a report past its retention period should go' using errcode = 'TFAIL';
  end if;
  if (select count(*) from public.credit_reports where user_id = '00000000-0000-0000-0000-00000000000e') <> 1 then
    raise exception 'each person''s newest report should stay' using errcode = 'TFAIL';
  end if;
  if (select count(*) from public.audit_log where action = 'old') <> 0
     or (select count(*) from public.audit_log where action = 'apply_retention') <> 2 then
    raise exception 'old audit rows should go, and each run be logged' using errcode = 'TFAIL';
  end if;
end $$;
update public.app_settings set value = null where key in ('retention.credit_reports_months', 'retention.audit_log_years');

-- ---------------------------------------------------------------- offers
reset role;
do $$ begin
  if (select total_cost from public.products where id = 'b0000000-0000-4000-8000-000000000004') <> 278000
     or (select total_cost from public.products where id = 'b0000000-0000-4000-8000-000000000001') is not null then
    raise exception 'a plan''s total is calculated; a loan''s depends on the search' using errcode = 'TFAIL';
  end if;
  begin
    insert into public.products (partner_id, category, name, pricing) values ('a0000000-0000-4000-8000-00000000000a', 'loans_rent', 'No price', 'loan');
    raise exception 'a product without a price was saved' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    update public.products set apply_url = 'http://insecure.example.com' where id = 'b0000000-0000-4000-8000-000000000001';
    raise exception 'an apply link without https was saved' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b"}', false) \g /dev/null
do $$
declare
  ref text;
begin
  begin
    insert into public.referrals (user_id, product_id, consent_id) values ('00000000-0000-0000-0000-00000000000b', 'b0000000-0000-4000-8000-000000000001', '30000000-0000-0000-0000-00000000000b');
    raise exception 'B wrote a hand-off directly' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  ref := public.start_handoff('b0000000-0000-4000-8000-000000000001', 200000, 6, 41700, 252000, 'handoff-v0-draft', 'Draft', null, null);
  if ref !~ '^CSH-[A-Z0-9]{10}$'
     or (select count(*) from public.referrals where reference = ref and status = 'sent') <> 1
     or (select count(*) from public.referral_events) <> 1
     or (select partner_id from public.consents where type = 'partner_referral' order by granted_at desc limit 1) <> 'a0000000-0000-4000-8000-00000000000a' then
    raise exception 'going to a partner should record the hand-off with a consent naming that partner' using errcode = 'TFAIL';
  end if;
  begin
    update public.referrals set status = 'funded';
    if found then raise exception 'B changed a hand-off''s status' using errcode = 'TFAIL'; end if;
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  insert into public.offer_searches (user_id, category, purpose, amount, term_months) values ('00000000-0000-0000-0000-00000000000b', 'loans_rent', 'rent', 300000, 6);
  begin
    insert into public.offer_searches (user_id, category, purpose) values ('00000000-0000-0000-0000-00000000000e', 'loans_rent', 'rent');
    raise exception 'B saved a search for E' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000e"}', false) \g /dev/null
do $$ begin
  if (select count(*) from public.referrals) <> 0 or (select count(*) from public.offer_searches) <> 0
     or (select count(*) from public.referral_events) <> 0 then
    raise exception 'E could see B''s hand-offs or searches' using errcode = 'TFAIL';
  end if;
end $$;
reset role;
set role service_role;
do $$
declare
  r uuid := (select id from public.referrals where user_id = '00000000-0000-0000-0000-00000000000b');
begin
  begin
    perform public.staff_update_handoff('00000000-0000-0000-0000-00000000000d', r, 'approved', null, null);
    raise exception 'a reviewer updated a hand-off' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    perform public.staff_update_handoff('00000000-0000-0000-0000-00000000000c', r, 'funded', null, null);
    raise exception 'a hand-off skipped a step' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  perform public.staff_update_handoff('00000000-0000-0000-0000-00000000000c', r, 'approved', 'FC-123', 5000);
  perform public.staff_update_handoff('00000000-0000-0000-0000-00000000000c', r, 'funded', null, null);
  if (select status from public.referrals where id = r) <> 'funded'
     or (select fee_amount from public.referrals where id = r) <> 5000
     or (select count(*) from public.referral_events where referral_id = r) <> 3
     or (select count(*) from public.notifications where type = 'offer_update') <> 2 then
    raise exception 'each step should be recorded and the person told' using errcode = 'TFAIL';
  end if;
end $$;
-- Withdrawing a hand-off consent marks a hand-off still with the partner as withdrawn.
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b"}', false) \g /dev/null
do $$
declare
  ref text := public.start_handoff('b0000000-0000-4000-8000-000000000004', 250000, 6, 38000, 278000, 'v0', 'Draft', null, null);
begin
  perform public.withdraw_consent((select consent_id from public.referrals where reference = ref));
  if (select status from public.referrals where reference = ref) <> 'withdrawn' then
    raise exception 'withdrawing the consent should withdraw the hand-off' using errcode = 'TFAIL';
  end if;
end $$;
reset role;

-- Interest method: flat or on what's still owed, nothing else.
do $$ begin
  if (select interest_method from public.products where id = 'b0000000-0000-4000-8000-000000000008') <> 'reducing'
     or (select interest_method from public.products where id = 'b0000000-0000-4000-8000-000000000001') <> 'flat' then
    raise exception 'example car and home loans should charge interest on what is still owed' using errcode = 'TFAIL';
  end if;
  begin
    update public.products set interest_method = 'compound' where id = 'b0000000-0000-4000-8000-000000000001';
    raise exception 'an unknown interest method was saved' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;

-- ---------------------------------------------------------------- credit builder
reset role;
do $$ begin
  if (select total_cost from public.products where id = 'b0000000-0000-4000-8000-000000000010') <> 66000 then
    raise exception 'a credit builder''s total is monthly × term + fee' using errcode = 'TFAIL';
  end if;
  begin
    insert into public.products (partner_id, category, name, pricing, amount, monthly, term_months, reports_to_crc)
      values ('a0000000-0000-4000-8000-00000000000a', 'credit_builder', 'Quiet builder', 'builder', 60000, 5500, 12, false);
    raise exception 'a credit builder that doesn''t report to CRC was saved' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    insert into public.products (partner_id, category, name, pricing, amount, monthly, term_months, reports_to_crc)
      values ('a0000000-0000-4000-8000-00000000000a', 'loans_rent', 'Builder in loans', 'builder', 60000, 5500, 12, true);
    raise exception 'a credit builder was saved outside its category' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b"}', false) \g /dev/null
insert into public.credit_builder_waitlist (user_id) values ('00000000-0000-0000-0000-00000000000b');
do $$ begin
  begin
    insert into public.credit_builder_waitlist (user_id) values ('00000000-0000-0000-0000-00000000000e');
    raise exception 'B put E on the waiting list' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    update public.credit_builder_waitlist set notified_at = now();
    if found then raise exception 'B marked themselves as told' using errcode = 'TFAIL'; end if;
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000e"}', false) \g /dev/null
do $$ begin
  if (select count(*) from public.credit_builder_waitlist) <> 0 then
    raise exception 'E could see who is on the waiting list' using errcode = 'TFAIL';
  end if;
end $$;
reset role;
set role service_role;
do $$ begin
  begin
    perform public.staff_notify_waitlist('00000000-0000-0000-0000-00000000000c');
    raise exception 'support told the waiting list' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    perform public.staff_notify_waitlist('00000000-0000-0000-0000-00000000000f');
    raise exception 'the waiting list was told while only an example credit builder exists' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;
reset role;
insert into public.partners (id, name, type, licence_number, regulator, status) values
  ('a0000000-0000-4000-8000-0000000000ff', 'Real Builder MFB', 'mfb', 'MFB/123', 'CBN', 'active');
insert into public.products (partner_id, category, name, pricing, amount, monthly, term_months, reports_to_crc, active)
  values ('a0000000-0000-4000-8000-0000000000ff', 'credit_builder', 'Builder', 'builder', 60000, 5500, 12, true, true);
set role service_role;
do $$ begin
  if public.staff_notify_waitlist('00000000-0000-0000-0000-00000000000f') <> 1
     or public.staff_notify_waitlist('00000000-0000-0000-0000-00000000000f') <> 0 then
    raise exception 'everyone on the list should be told once' using errcode = 'TFAIL';
  end if;
end $$;
reset role;

-- ---------------------------------------------------------------- lenders' checks and reminders
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b"}', false) \g /dev/null
do $$
declare
  c uuid;
begin
  begin
    perform public.start_preapproval('b0000000-0000-4000-8000-000000000004', 'v0', 'Draft', null, null);
    raise exception 'a check was started on a product without one' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  c := public.start_preapproval('b0000000-0000-4000-8000-000000000001', 'preapproval-v1-draft', 'Draft', null, null);
  if (select partner_id from public.consents where id = c) <> 'a0000000-0000-4000-8000-00000000000a' then
    raise exception 'the check consent should name the lender' using errcode = 'TFAIL';
  end if;
  begin
    insert into public.preapproval_checks (user_id, product_id, consent_id, outcome)
      values ('00000000-0000-0000-0000-00000000000b', 'b0000000-0000-4000-8000-000000000001', c, 'likely');
    raise exception 'a person wrote their own lender check result' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;
reset role;
do $$
declare
  c uuid := (select id from public.consents where type = 'preapproval_check' order by granted_at desc limit 1);
begin
  insert into public.preapproval_checks (user_id, product_id, consent_id, outcome)
    values ('00000000-0000-0000-0000-00000000000b', 'b0000000-0000-4000-8000-000000000001', c, 'likely');
  begin
    insert into public.preapproval_checks (user_id, product_id, consent_id, outcome)
      values ('00000000-0000-0000-0000-00000000000b', 'b0000000-0000-4000-8000-000000000007', c, 'likely');
    raise exception 'a check result used a consent naming another lender' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    insert into public.preapproval_checks (user_id, product_id, consent_id, outcome)
      values ('00000000-0000-0000-0000-00000000000b', 'b0000000-0000-4000-8000-000000000001', c, 'approved');
    raise exception 'a check result said approved' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    insert into public.notifications (user_id, type, title, body, link)
      values ('00000000-0000-0000-0000-00000000000b', 'system', 'x', 'y', 'https://phishing.example');
    raise exception 'a notification linked outside the app' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000e"}', false) \g /dev/null
set role authenticated;
do $$ begin
  if (select count(*) from public.preapproval_checks) <> 0 then
    raise exception 'E could see B''s lender checks' using errcode = 'TFAIL';
  end if;
end $$;
reset role;
-- Reminders: once for someone with tips to do, then not again within 30 days; never for
-- someone who switched them off.
insert into public.profiles (user_id, full_name, phone) values ('00000000-0000-0000-0000-00000000000b', 'Example B', '+2348030000002')
  on conflict (user_id) do nothing;
insert into public.tip_sets (id, user_id, rules_version, active) values ('50000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', 'rules-v1', true);
insert into public.tips (user_id, tip_set_id, sort_order, title, detail, finding_key, finding_type, state)
  values ('00000000-0000-0000-0000-00000000000b', '50000000-0000-0000-0000-00000000000b', 0, 'T', 'D', 'k1', 'no_credit_history', 'to_do'),
         ('00000000-0000-0000-0000-00000000000b', '50000000-0000-0000-0000-00000000000b', 1, 'T', 'D', 'k2', 'many_searches_6m', 'done');
set role service_role;
do $$ begin
  perform public.send_monthly_reminders();
  perform public.send_monthly_reminders();
  if (select count(*) from public.notifications where user_id = '00000000-0000-0000-0000-00000000000b' and type = 'reminder') <> 1
     or (select title from public.notifications where user_id = '00000000-0000-0000-0000-00000000000b' and type = 'reminder') <> 'You have 1 tip still to do' then
    raise exception 'one reminder a month about the tips still to do' using errcode = 'TFAIL';
  end if;
end $$;
reset role;
update public.profiles set reminders = false, last_reminded_at = null where user_id = '00000000-0000-0000-0000-00000000000b';
set role service_role;
do $$ begin
  perform public.send_monthly_reminders();
  if (select count(*) from public.notifications where user_id = '00000000-0000-0000-0000-00000000000b' and type = 'reminder') <> 1 then
    raise exception 'someone who switched reminders off got one' using errcode = 'TFAIL';
  end if;
end $$;
reset role;

-- ---------------------------------------------------------------- signed out
reset role;
set role anon;
do $$ begin
  begin
    perform 1 from public.products;
    raise exception 'someone signed out could read products' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;
reset role;

-- ---------------------------------------------------------------- money guides
-- Anyone can read published guides, signed in or not; drafts stay hidden; only the server writes.
reset role;
insert into public.guides (slug, topic, title, summary, body, published)
  values ('draft-guide', 'money', 'A draft', 'Not ready for people yet.', 'Draft body for testing only.', false);
set role anon;
do $$ begin
  if (select count(*) from public.guides) <> 12 or (select count(*) from public.guides where language = 'pcm') <> 6 then
    raise exception 'signed-out people should see the 12 published guides (6 English, 6 Pidgin) only' using errcode = 'TFAIL';
  end if;
  if exists (select 1 from public.guides where slug = 'draft-guide') then
    raise exception 'a draft guide was shown' using errcode = 'TFAIL';
  end if;
  begin
    insert into public.guides (slug, topic, title, summary, body) values ('x', 'money', 'Bad', 'Not allowed here.', 'Should never be written.');
    raise exception 'someone signed out wrote a guide' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b"}', false) \g /dev/null
do $$ begin
  if (select count(*) from public.guides) <> 12 then
    raise exception 'signed-in people should see the 12 published guides only' using errcode = 'TFAIL';
  end if;
  begin
    update public.guides set title = 'Changed' where slug = 'make-a-budget' and language = 'en';
    if found then raise exception 'a person changed a guide' using errcode = 'TFAIL'; end if;
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    delete from public.guides where slug = 'make-a-budget';
    if found then raise exception 'a person deleted a guide' using errcode = 'TFAIL'; end if;
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;
reset role;
do $$ begin
  if (select title from public.guides where slug = 'make-a-budget' and language = 'en') <> 'Making a monthly budget' then
    raise exception 'a guide was changed by someone who shouldn''t' using errcode = 'TFAIL';
  end if;
  begin
    insert into public.guides (slug, topic, title, summary, body) values ('Bad Slug', 'money', 'Bad', 'Bad slug guide.', 'Should be refused by the check.');
    raise exception 'a guide with a bad address was saved' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;
delete from public.guides where slug = 'draft-guide';

-- ---------------------------------------------------------------- languages
-- People set their own language only; notifications the database writes come in Pidgin for
-- people who chose it.
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b"}', false) \g /dev/null
do $$ begin
  perform public.set_language('pcm');
  begin
    perform public.set_language('fr');
    raise exception 'an unknown language was saved' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;
reset role;
set role anon;
do $$ begin
  begin
    perform public.set_language('pcm');
    raise exception 'someone signed out set a language' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
end $$;
reset role;
do $$ begin
  if (select language from public.profiles where user_id = '00000000-0000-0000-0000-00000000000b') <> 'pcm' then
    raise exception 'the language choice was not saved' using errcode = 'TFAIL';
  end if;
  insert into public.notifications (user_id, type, title, body)
    values ('00000000-0000-0000-0000-00000000000b', 'system', 'Your dispute has an update', 'Open Report, then Disputes, to see it.'),
           ('00000000-0000-0000-0000-00000000000b', 'reminder', 'You have 3 tips still to do', 'Each one you finish can make your record stronger.'),
           ('00000000-0000-0000-0000-00000000000b', 'system', 'A message the team typed', 'Kept exactly as typed.');
  if not exists (select 1 from public.notifications where user_id = '00000000-0000-0000-0000-00000000000b' and title = 'Your dispute get update' and body = 'Open Report, then Disputes, make you see am.')
     or not exists (select 1 from public.notifications where user_id = '00000000-0000-0000-0000-00000000000b' and title = 'You get 3 tips wey you never do')
     or not exists (select 1 from public.notifications where user_id = '00000000-0000-0000-0000-00000000000b' and title = 'A message the team typed') then
    raise exception 'notifications should come in Pidgin for people who chose it, and typed ones stay as typed' using errcode = 'TFAIL';
  end if;
  if (select count(*) from public.feature_switches where key = 'pidgin' and not enabled) <> 1 then
    raise exception 'Pidgin should start switched off' using errcode = 'TFAIL';
  end if;
  delete from public.notifications where user_id = '00000000-0000-0000-0000-00000000000b' and type in ('system', 'reminder') and created_at > now() - interval '1 minute';
  update public.profiles set language = 'en' where user_id = '00000000-0000-0000-0000-00000000000b';
end $$;

do $$ begin
  if (select full_name from public.profiles where user_id = '00000000-0000-0000-0000-00000000000a') <> 'Example A' then
    raise exception 'B changed A''s profile' using errcode = 'TFAIL';
  end if;
end $$;

-- Deleting an account: the server runs prepare_account_deletion, then deletes the sign-in
-- account. Consents stay (with the person removed); everything else of theirs goes.
reset role;
insert into public.example_sms_inbox (phone, body) values ('+2348031234567', 'Your Cashara code is 123456.');
insert into public.referrals (user_id, product_id, consent_id) values
  ('00000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-0000000000aa');
set role service_role;
select public.prepare_account_deletion('00000000-0000-0000-0000-00000000000a') \g /dev/null
reset role;
do $$ begin
  if (select count(*) from public.consents where user_id = '00000000-0000-0000-0000-00000000000a' and withdrawn_at is null) <> 0 then
    raise exception 'deleting should withdraw every consent' using errcode = 'TFAIL';
  end if;
  if (select count(*) from public.tip_feedback where user_id = '00000000-0000-0000-0000-00000000000a') <> 0
     or (select count(*) from public.example_sms_inbox where phone = '+2348031234567') <> 0 then
    raise exception 'deleting should remove feedback notes and test texts' using errcode = 'TFAIL';
  end if;
end $$;
delete from auth.users where id = '00000000-0000-0000-0000-00000000000a';
do $$ begin
  -- 3 consents from earlier checks, plus one for each of A's 4 disputes.
  if (select count(*) from public.consents where user_id is null) <> 7 then
    raise exception 'consents should stay after an account is deleted' using errcode = 'TFAIL';
  end if;
  if (select count(*) from public.profiles where user_id = '00000000-0000-0000-0000-00000000000a') <> 0 or (select count(*) from public.goals) <> 0
     or (select count(*) from public.disputes where user_id = '00000000-0000-0000-0000-00000000000a') <> 0
     or (select count(*) from public.dispute_events where user_id = '00000000-0000-0000-0000-00000000000a') <> 0
     or (select count(*) from public.credit_reports where user_id = '00000000-0000-0000-0000-00000000000a') <> 0
     or (select count(*) from public.report_accounts where user_id = '00000000-0000-0000-0000-00000000000a') <> 0
     or (select count(*) from public.referrals where user_id = '00000000-0000-0000-0000-00000000000a') <> 0 or (select count(*) from public.tips where user_id = '00000000-0000-0000-0000-00000000000a') <> 0
     or (select count(*) from public.identity_checks where user_id = '00000000-0000-0000-0000-00000000000a') <> 0 then
    raise exception 'personal data should go when an account is deleted' using errcode = 'TFAIL';
  end if;
  if (select count(*) from public.audit_log where action = 'delete_account') <> 1 then
    raise exception 'the deletion should be in the audit log' using errcode = 'TFAIL';
  end if;
end $$;

\echo All database checks passed.
