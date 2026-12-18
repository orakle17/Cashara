-- Milestone 12: money guides.
-- * guides: short plain-language guides the team writes and edits in admin. Anyone can read a
--   published guide (no sign-in needed: they hold no personal data). Only the server writes,
--   for the team, and every change is logged in audit_log.
-- * The six starter guides below are Cashara's own drafts. Real people don't sign up until the
--   team ticks "Money guides read and approved" on Team admin → Launch.
--
-- Body format (see src/domain/guides/format.ts): "## " starts a heading, "- " a bullet,
-- a blank line separates paragraphs, **bold**, and [words](/a-cashara-screen or https://…).
-- Never HTML.

create table public.guides (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60),
  topic text not null check (topic in ('credit', 'borrowing', 'money')),
  title text not null check (char_length(title) between 3 and 80),
  summary text not null check (char_length(summary) between 10 and 160),
  body text not null check (char_length(body) between 20 and 20000),
  sort_order integer not null default 100,
  published boolean not null default false,
  updated_by uuid references public.staff_members (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger set_updated_at before update on public.guides for each row execute function public.set_updated_at();
alter table public.guides enable row level security;
revoke all on public.guides from anon, authenticated;
grant select on public.guides to anon, authenticated;
create policy "Anyone can read published guides" on public.guides
  for select to anon, authenticated using (published);

-- ---------------------------------------------------------------- starter guides
insert into public.guides (slug, topic, title, summary, sort_order, published, body) values
('what-is-a-credit-report', 'credit', 'What a credit report is',
 'What lenders see about you, who keeps it, and how to see your own.', 10, true,
$g$A credit report is a record of how you have handled money you borrowed. Banks, loan apps and some shops send it to credit bureaus every month.

## Who keeps it

Nigeria has credit bureaus licensed by the Central Bank of Nigeria. CRC Credit Bureau is one of them, and it is the one Cashara works with.

The bureau doesn't decide whether you get a loan. It only keeps the record. Each lender decides for itself.

## What's on it

- **Your accounts:** loans, credit cards and pay-small-small plans, with how much you owe.
- **Your payments:** month by month, whether you paid on time or late.
- **Searches:** each time a lender looked at your report.
- **Your details:** name, date of birth, phone and address, so the bureau can find you.

It doesn't show your salary, your savings or what you spend money on.

## Why it matters

When you ask for a loan, a phone on credit or sometimes a flat, the lender may check your report. A record of on-time payments makes it easier to say yes.

## No report at all?

That's common in Nigeria, and it isn't a bad mark. It means lenders can't see a history yet. [See how to start one](/build).

## See your own

You can ask a credit bureau for your own report. Cashara shows yours in plain words on the [Report](/report) screen.$g$),

('what-your-score-means', 'credit', 'What your score means',
 'The number from 300 to 850, what moves it, and what doesn''t.', 20, true,
$g$Your credit score is a number from 300 to 850 that CRC works out from your report. Higher is better. Cashara shows it, but doesn't make it: Cashara has no score of its own.

## What moves it most

- **Paying on time, every month.** Late payments, especially recent ones, pull it down the most.
- **How much of your limits you use.** Owing close to the full limit on a card or overdraft can lower it.
- **How long you've had credit.** A longer record of on-time payments helps.
- **Lots of new applications at once.** Each search shows on your report, and many in a short time can worry lenders.

## What doesn't move it

- Checking your own report in Cashara.
- Your salary, your savings, or where you live.
- Your age, religion or tribe.

## It changes slowly

Your score is updated as lenders send new information, usually once a month. Small steps, like paying on time for a few months, add up. No app can promise a score, and nobody can buy you a better one.

## What to do next

Your [Tips](/tips) show the steps that matter most for your own report.$g$),

('fix-a-mistake', 'credit', 'How to fix a mistake on your report',
 'What to do if an account isn''t yours or a payment is wrong.', 30, true,
$g$Mistakes happen. A lender can send the wrong amount, mark a payment late when you paid on time, or put someone else's account on your report. You have the right to ask for it to be fixed.

## Step 1: Find the record

Open [Report](/report) and tap the account or search that looks wrong.

## Step 2: Tell us what's wrong

Tap **This isn't mine** or **Something's wrong with this**, pick the reason and add a short note. If you have proof, like a bank alert or a receipt, keep it ready.

## Step 3: We send it to CRC

With your permission, Cashara sends the dispute to CRC. CRC checks with the lender who sent the record.

## Step 4: Follow it

Each step shows under **Disputes** on the Report screen, and we tell you in Notifications when it moves.

## Good to know

- Fixing a real mistake is free. Nobody should charge you to remove a true record.
- A true late payment can't be removed, but it matters less as time passes and you pay on time.
- You can also talk to the lender yourself. They can correct what they sent.$g$),

('borrowing-safely', 'borrowing', 'Borrowing safely',
 'How to see what a loan really costs, and the warning signs of a bad lender.', 40, true,
$g$Before you borrow, look at the **total you'll pay**, not only the monthly payment. A small monthly payment over a long time can cost much more.

## Flat or reducing interest

Lenders charge interest in two ways:

- **Flat:** interest on the full amount, every month, even as you pay it down.
- **Reducing:** interest only on what you still owe, so it gets smaller each month.

For the same rate, flat costs more. For example, borrowing ₦120,000 at 5% a month for 6 months:

- Flat: ₦26,000 a month, ₦156,000 in total.
- Reducing: ₦23,643 a month, ₦141,858 in total.

Ask the lender which one they use. The [loan cost calculator](/guides/loan-calculator) works out both.

## Count every cost

Add up the fees, any deposit and every monthly payment. That's what the loan really costs you.

## Warning signs

- The app asks to read your contacts, photos or messages.
- They threaten to call or message your family and friends if you pay late. That's against the rules.
- They ask for a fee before giving you the loan.
- They rush you: "offer ends today".
- You can't find their full name, address or licence.

Digital lenders must be registered with the FCCPC (Federal Competition and Consumer Protection Commission). Check its list before you borrow from a loan app.

## Can you pay it back?

Look at what's left after your essential spending each month. The [budget calculator](/guides/budget-calculator) can help. If a repayment would leave you short for rent, food or school fees, it's safer to wait.$g$),

('make-a-budget', 'money', 'Making a monthly budget',
 'A simple way to see where your money goes and what''s left.', 50, true,
$g$A budget is a plan for your money each month. It shows what comes in, what goes out, and what's left.

## Step 1: What comes in

Write down your take-home pay: what lands in your account after tax and pension. Add any other regular money, like a side business or rent you collect.

If your income changes from month to month, use a quiet month, not your best one.

## Step 2: What goes out

List what you spend each month:

- Rent and bills: electricity, water, waste
- Food
- Transport and fuel
- School fees (divide a term's fees by the months it covers)
- Data and airtime
- Family support
- Ajo, esusu or other contributions
- Loan repayments
- Savings

Bank alerts and your transfer history help you remember.

## Step 3: What's left

Take what goes out away from what comes in. If it's below zero, look for the biggest costs you can lower first.

## Tips that help

- **Pay yourself first.** Move savings out on payday, before you spend.
- **Keep a small emergency fund,** so a surprise bill doesn't mean a loan.
- **Check once a month** and adjust.

The [budget calculator](/guides/budget-calculator) does the sums for you. What you type stays on your phone.$g$),

('how-a-credit-builder-works', 'credit', 'How a credit builder works',
 'A way to build a record of on-time payments when you have little or none.', 60, true,
$g$If you have no credit record, or a short one, lenders have little to go on. A credit builder helps you build a record of on-time payments without borrowing money to spend.

## How it works

- A licensed lender holds an amount for you in a locked account in your name.
- You pay a small amount each month, like a loan, but you're paying towards money that's already yours.
- Each on-time payment is reported to CRC, so your report shows a growing record.
- At the end, you get the money back.

## What it costs

The lender charges for it, through fees or interest. Cashara always shows the total you'll pay, what you get back, and the difference: what it costs you.

## Is it for you?

It suits people who:

- have no credit record, or a short one
- can pay the monthly amount every month without strain

A missed payment is reported too, so only start one if the monthly amount fits your budget.

## Other ways to start

Paying a phone or solar plan on time can also build your record, if the company reports to CRC. [See what's available](/build).$g$);
