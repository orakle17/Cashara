-- Milestone 4: tips engine.
-- * Each tip has a stable key (finding type + the account it's about) so progress carries
--   over when tips are rebuilt after a report refresh.
-- * The first DRAFT tip templates, matching src/domain/tips/templates.ts (a test checks they
--   stay in step). approved_at stays empty until the team approves them.

alter table public.tips add column finding_key text;
alter table public.tips add column finding_type text;
update public.tips set finding_key = id::text where finding_key is null;
alter table public.tips alter column finding_key set not null;
create unique index tips_one_per_key_in_set on public.tips (tip_set_id, finding_key);

insert into public.tip_templates (finding_type, version, title_template, detail_template, active) values
  ('account_unpaid', 1, 'Contact {lender} to agree a way to repay', 'Your {account_type} with {lender} hasn''t been paid as agreed. Settled accounts look better than unpaid ones.', true),
  ('record_mismatch', 1, 'Check the {account_type} with {lender}', 'The {fields} on it doesn''t match yours. If it isn''t yours, raise a dispute and we''ll help you ask CRC to check it.', true),
  ('late_payment_12m', 1, 'Pay {lender} on time for the next {months_needed} months', 'Recent late payments affect your score the most. Your last late payment was in {last_late_month}.', true),
  ('no_credit_history', 1, 'Start your credit record', 'Start a record with a small credit builder or a phone payment plan. Each on-time payment is added to your report.', true),
  ('goal_needs_longer_record', 1, 'Build {months_needed} months of on-time payments', 'You need {months_needed} months of on-time payments for {goal}. You have {months_have}.', true),
  ('many_searches_6m', 1, 'Avoid applying to several lenders at once', 'You''ve had {count} lender searches in 6 months. Many searches close together can worry lenders.', true);

-- "This isn't right" feedback must be about the person's own tip.
create or replace function public.tip_feedback_own_tip()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.tip_id is not null and not exists (
    select 1 from public.tips t where t.id = new.tip_id and t.user_id = new.user_id
  ) then
    raise exception 'Feedback must be about your own tip' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger tip_feedback_own_tip before insert on public.tip_feedback
  for each row execute function public.tip_feedback_own_tip();
