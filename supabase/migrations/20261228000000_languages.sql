-- Milestone 15: English and Pidgin (Naijá).
-- * profiles.language: the language a person chose ('en' or 'pcm'), so texts and
--   notifications can use it. Also kept in a cookie on the phone for before sign-in.
-- * feature_switches gets 'pidgin': Pidgin is offered only while it's on. On the live app it
--   can go on only once a fluent reader has signed off the translation (a launch check).
-- * guides.language: each guide can have a Pidgin version; English shows where there isn't one.
-- * Notifications the database writes are put into Pidgin for people who chose it, from the
--   notification_wording table (staff-typed messages stay as typed).
-- Consents stay in English until the lawyer approves Pidgin wording; the consent's version
-- already records exactly which wording was shown.

alter table public.profiles
  add column language text not null default 'en' check (language in ('en', 'pcm'));

alter table public.feature_switches drop constraint feature_switches_key_check;
alter table public.feature_switches
  add constraint feature_switches_key_check
  check (key in ('credit_builder', 'offers', 'preapproval', 'payments', 'pidgin'));
insert into public.feature_switches (key, enabled, note)
  values ('pidgin', false, 'Switch on once a fluent reader has checked the Pidgin')
  on conflict (key) do nothing;

-- ---------------------------------------------------------------- guides
alter table public.guides add column language text not null default 'en' check (language in ('en', 'pcm'));
alter table public.guides drop constraint guides_slug_key;
alter table public.guides add constraint guides_slug_language_key unique (slug, language);

-- ---------------------------------------------------------------- notifications
create table public.notification_wording (
  id uuid primary key default gen_random_uuid(),
  en text not null unique,
  pcm text not null check (char_length(pcm) between 3 and 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger set_updated_at before update on public.notification_wording for each row execute function public.set_updated_at();
alter table public.notification_wording enable row level security;
revoke all on public.notification_wording from anon, authenticated;

insert into public.notification_wording (en, pcm) values
  ('Your dispute has an update', 'Your dispute get update'),
  ('Open Report, then Disputes, to see it.', 'Open Report, then Disputes, make you see am.'),
  ('Your credit report is ready', 'Your credit report don ready'),
  ('Open Cashara to see your report and tips.', 'Open Cashara make you see your report and tips.'),
  ('We need a new copy of your report', 'We need new copy of your report'),
  ('The lender has replied to your application', 'The lender don reply your application'),
  ('The lender says your money has been paid out', 'The lender talk say dem don pay your money'),
  ('Open Offers, then Your applications, to see it.', 'Open Offers, then Your applications, make you see am.'),
  ('A credit builder is ready', 'Credit builder don ready'),
  ('Open Build in Cashara to see it.', 'Open Build for Cashara make you see am.'),
  ('You have 1 tip still to do', 'You get 1 tip wey you never do'),
  ('Each one you finish can make your record stronger.', 'Each one wey you finish fit make your record strong pass before.'),
  ('Your report is over 3 months old', 'Your report don pass 3 months'),
  ('Share a newer report from CRC to keep your tips up to date.', 'Share newer report from CRC make your tips dey up to date.');

create or replace function public.notification_in_language()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  lang text;
  n text;
begin
  select language into lang from public.profiles where user_id = new.user_id;
  if lang is distinct from 'pcm' then
    return new;
  end if;
  select w.pcm into n from public.notification_wording w where w.en = new.title;
  if n is not null then
    new.title := n;
  elsif new.title ~ '^You have [0-9]+ tips still to do$' then
    new.title := 'You get ' || substring(new.title from '[0-9]+') || ' tips wey you never do';
  end if;
  n := null;
  select w.pcm into n from public.notification_wording w where w.en = new.body;
  if n is not null then
    new.body := n;
  end if;
  return new;
end;
$$;
create trigger notification_in_language before insert on public.notifications
  for each row execute function public.notification_in_language();

-- People choose their own language.
create or replace function public.set_language(p_language text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first' using errcode = 'insufficient_privilege';
  end if;
  if p_language not in ('en', 'pcm') then
    raise exception 'Unknown language' using errcode = 'check_violation';
  end if;
  update public.profiles set language = p_language where user_id = auth.uid();
end;
$$;
revoke all on function public.set_language(text) from public, anon;
grant execute on function public.set_language(text) to authenticated;

-- ---------------------------------------------------------------- Pidgin guides
-- DRAFT Pidgin versions of the six starter guides. Shown only to people who chose Pidgin, and
-- only while Pidgin is switched on. The team edits them in Team admin → Guides.
insert into public.guides (slug, language, topic, title, summary, sort_order, published, body) values
('what-is-a-credit-report', 'pcm', 'credit', 'Wetin credit report be',
 'Wetin lenders dey see about you, who dey keep am, and how you fit see your own.', 10, true,
$g$Credit report na record of how you don handle money wey you borrow. Banks, loan apps and some shops dey send am to credit bureaus every month.

## Who dey keep am

Nigeria get credit bureaus wey Central Bank of Nigeria give licence. CRC Credit Bureau na one of them, and na the one Cashara dey work with.

The bureau no dey decide if you go get loan. Na only the record e dey keep. Each lender go decide for himself.

## Wetin dey inside

- **Your accounts:** loans, credit cards and pay-small-small plans, with how much you owe.
- **Your payments:** month by month, whether you pay on time or late.
- **Searches:** every time lender look your report.
- **Your details:** name, date of birth, phone and address, make the bureau fit find you.

E no dey show your salary, your savings or wetin you dey spend money on.

## Why e matter

When you ask for loan, phone for credit or sometimes house, the lender fit check your report. Record of on-time payments go make am easier for them to gree.

## You no get report at all?

E common for Nigeria, and e no be bad mark. E mean say lenders no fit see history yet. [See how to start one](/build).

## See your own

You fit ask credit bureau for your own report. Cashara dey show your own for plain talk for the [Report](/report) screen.$g$),

('what-your-score-means', 'pcm', 'credit', 'Wetin your score mean',
 'The number from 300 to 850, wetin dey move am, and wetin no dey move am.', 20, true,
$g$Your credit score na number from 300 to 850 wey CRC dey calculate from your report. The higher, the better. Cashara dey show am, but Cashara no dey make am: Cashara no get score of its own.

## Wetin dey move am pass

- **To pay on time, every month.** Late payments, especially the recent ones, dey pull am down pass.
- **How much of your limit you dey use.** If you owe near the full limit for card or overdraft, e fit bring am down.
- **How long you don get credit.** Long record of on-time payments dey help.
- **Plenty new applications at once.** Every search dey show for your report, and plenty of them for short time fit make lenders worry.

## Wetin no dey move am

- To check your own report for Cashara.
- Your salary, your savings, or where you dey live.
- Your age, religion or tribe.

## E dey change slowly

Your score dey update as lenders dey send new information, usually once every month. Small steps, like to pay on time for some months, dey add up. No app fit promise you score, and nobody fit buy you better one.

## Wetin you fit do next

Your [Tips](/tips) dey show the steps wey matter pass for your own report.$g$),

('fix-a-mistake', 'pcm', 'credit', 'How to fix mistake for your report',
 'Wetin you go do if account no be your own or payment no correct.', 30, true,
$g$Mistake dey happen. Lender fit send wrong amount, mark payment as late when you pay on time, or put another person account for your report. You get right to ask make dem fix am.

## Step 1: Find the record

Open [Report](/report) and tap the account or search wey no look correct.

## Step 2: Tell us wetin no correct

Tap **This one no be my own** or **Something no correct for this one**, choose the reason and write short note. If you get proof, like bank alert or receipt, keep am ready.

## Step 3: We go send am to CRC

With your permission, Cashara go send the dispute to CRC. CRC go check with the lender wey send the record.

## Step 4: Follow am

Each step go show under **Disputes** for the Report screen, and we go tell you for Notifications when e move.

## Good to know

- To fix real mistake na free. Nobody suppose collect money to remove true record.
- True late payment no fit comot, but e go matter less as time dey pass and you dey pay on time.
- You fit also talk to the lender yourself. Dem fit correct wetin dem send.$g$),

('borrowing-safely', 'pcm', 'borrowing', 'How to borrow well',
 'How to see wetin loan really cost, and the signs of bad lender.', 40, true,
$g$Before you borrow, look the **total wey you go pay**, no be only the monthly payment. Small monthly payment for long time fit cost you plenty pass.

## Flat or reducing interest

Lenders dey charge interest two ways:

- **Flat:** interest on the full amount, every month, even as you dey pay am down.
- **Reducing:** interest only on wetin you still owe, so e go dey small every month.

For the same rate, flat dey cost pass. For example, if you borrow ₦120,000 at 5% every month for 6 months:

- Flat: ₦26,000 every month, ₦156,000 in total.
- Reducing: ₦23,643 every month, ₦141,858 in total.

Ask the lender which one dem dey use. The [loan cost calculator](/guides/loan-calculator) go calculate the two.

## Count every cost

Add the fees, any deposit and every monthly payment. Na wetin the loan really cost you be that.

## Signs of bad lender

- The app wan read your contacts, photos or messages.
- Dem dey threaten say dem go call or message your family and friends if you pay late. E dey against the rules.
- Dem dey ask for fee before dem give you the loan.
- Dem dey rush you: "the offer go end today".
- You no fit find their full name, address or licence.

Digital lenders must register with FCCPC (Federal Competition and Consumer Protection Commission). Check their list before you borrow from loan app.

## You fit pay am back?

Look wetin go remain after the things wey you must spend on every month. The [budget calculator](/guides/budget-calculator) fit help. If the repayment go make your money no reach for rent, food or school fees, e safer make you wait.$g$),

('make-a-budget', 'pcm', 'money', 'How to make monthly budget',
 'Easy way to see where your money dey go and wetin remain.', 50, true,
$g$Budget na plan for your money every month. E dey show wetin dey enter, wetin dey comot, and wetin remain.

## Step 1: Wetin dey enter

Write your take-home pay: wetin dey land for your account after tax and pension. Add any other money wey dey enter regularly, like side business or rent wey you dey collect.

If your money dey change from month to month, use month wey e no too enter, no be your best month.

## Step 2: Wetin dey comot

List wetin you dey spend every month:

- Rent and bills: light, water, waste
- Food
- Transport and fuel
- School fees (divide one term fees by the months wey e cover)
- Data and airtime
- Family support
- Ajo, esusu or other contributions
- Loan repayments
- Savings

Bank alerts and your transfer history go help you remember.

## Step 3: Wetin remain

Remove wetin dey comot from wetin dey enter. If e dey below zero, look for the biggest costs wey you fit reduce first.

## Tips wey dey help

- **Pay yourself first.** Move savings comot for payday, before you spend.
- **Keep small emergency money,** so surprise bill no go mean loan.
- **Check am once every month** and adjust.

The [budget calculator](/guides/budget-calculator) go do the calculation for you. Wetin you type go stay for your phone.$g$),

('how-a-credit-builder-works', 'pcm', 'credit', 'How credit builder dey work',
 'Way to build record of on-time payments when you no get, or get small.', 60, true,
$g$If you no get credit record, or e short, lenders no get much to look. Credit builder dey help you build record of on-time payments without to borrow money wey you go spend.

## How e dey work

- Licensed lender go hold some money for you inside locked account for your name.
- You go dey pay small money every month, like loan, but na money wey don already be your own you dey pay towards.
- Every on-time payment go reach CRC, so your report go show record wey dey grow.
- For the end, you go collect the money back.

## Wetin e cost

The lender dey charge for am, through fees or interest. Cashara go always show the total wey you go pay, wetin you go collect back, and the difference: wetin e cost you.

## E good for you?

E fit people wey:

- no get credit record, or the one wey dem get short
- fit pay the monthly amount every month without wahala

If you miss payment, dem go report am too, so start one only if the monthly amount fit your budget.

## Other ways to start

To pay phone or solar plan on time fit also build your record, if the company dey report to CRC. [See wetin dey](/build).$g$);
