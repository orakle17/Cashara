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
  if (select count(*) from public.products) <> 2 then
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

-- A can withdraw a consent, but never edit its wording, and can't withdraw twice.
update public.consents set withdrawn_at = now() where type = 'marketing';
do $$ begin
  if (select count(*) from public.consents where type = 'marketing' and withdrawn_at is not null) <> 1 then
    raise exception 'withdrawing a consent didn''t work' using errcode = 'TFAIL';
  end if;
  begin
    update public.consents set wording_text = 'Changed' where id = '30000000-0000-0000-0000-00000000000a';
    raise exception 'A edited a consent''s wording' using errcode = 'TFAIL';
  exception when others then if sqlstate = 'TFAIL' then raise; end if; end;
  begin
    update public.consents set withdrawn_at = now() where type = 'marketing';
    raise exception 'a withdrawn consent was changed again' using errcode = 'TFAIL';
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

do $$ begin
  if (select full_name from public.profiles where user_id = '00000000-0000-0000-0000-00000000000a') <> 'Example A' then
    raise exception 'B changed A''s profile' using errcode = 'TFAIL';
  end if;
end $$;

-- Deleting an account keeps its consents (with the person removed) and removes the rest.
delete from public.referrals where user_id = '00000000-0000-0000-0000-00000000000a';
delete from public.credit_reports where user_id = '00000000-0000-0000-0000-00000000000a';
delete from auth.users where id = '00000000-0000-0000-0000-00000000000a';
do $$ begin
  if (select count(*) from public.consents where user_id is null) <> 3 then
    raise exception 'consents should stay after an account is deleted' using errcode = 'TFAIL';
  end if;
  if (select count(*) from public.profiles) <> 0 or (select count(*) from public.goals) <> 0 then
    raise exception 'personal data should go when an account is deleted' using errcode = 'TFAIL';
  end if;
end $$;

\echo All database checks passed.
