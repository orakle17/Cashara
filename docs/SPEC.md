# Cashara App Build Spec

Dec 9, 2026 · @Philip

## Summary

Cashara is a credit-health app for Nigerians. It shows people their credit report in plain language, gives them personalised tips to build or improve their credit, and, when they're ready, matches them with offers from licensed partners. **Cashara never lends money and never sells user data.**

**Build every feature now.** The whole app is built in one programme of work:

- Sign-up with phone number, identity check (BVN or NIN, a setting; see **Identity number**) and recorded consent
- Credit health home: score, next step, what's helping or hurting
- Credit report explained, with disputes for records that look wrong
- Personalised tips to improve your score, generated automatically and tracked
- Goals: loans and rent, phones, solar, cars, homes, business
- Credit builder with a partner
- Offers by category, with fit labels, full costs and consented referrals
- Pre-approval: lenders' own eligibility checks, where they offer them (optional extra, switched off until a partner offers a check that's worth the extra step)
- Alerts when a report changes, plus reminders
- Money guides and simple calculators (loan cost, budget)
- Optional premium tier with in-app payment
- Admin dashboard for disputes, support, partners, products and tip templates

**Feature switches.** Every feature that depends on a partner (bureau, credit builder, offers, pre-approval, payments) runs on a **mock** now and sits behind a switch in admin (Team admin → Switches; administrators only, with a reason each time; on the live app a feature can't go on while it still uses the mock). It's fully built and testable today, and is switched on for real users only when that partner's contract is signed. In the screens table below, version 1 means live at launch and version 2 means built now and switched on when the partner is ready.

**Out of scope:** lending of any kind, holding customer money (beyond premium subscription payments through a licensed payment provider), and a native iPhone or Android app for now. Credit cards can be added later as an offer category from admin.

## Product principles

Every feature must follow these. If a request conflicts with one, stop and flag it.

1. **Cashara never lends and never holds money.** Partners hold licences, funds and credit risk.
2. **Consent before every credit report pull.** Record who consented, to what, when, and the exact wording shown.
3. **Collect the minimum.** No data the current feature doesn't need. Never sell or share data without explicit consent.
4. **Plain language everywhere.** No jargon. A secondary-school reader should understand every screen.
5. **Show the total cost.** Every offer shows deposit, monthly payment, term and total you'll pay, and says that Cashara may be paid.
6. **Lenders decide, Cashara advises.** No screen may say or imply that someone is approved.
7. **Sample data stays labelled.** Anything that isn't real (example offers, placeholder partners) is marked as an example.
8. **Built for Nigerian phones and networks.** Low-end Android, slow or patchy data, naira formatting, West Africa Time.

## Tech stack

Recommended for a small team building with Claude Code. Claude Code may propose changes, but should explain the trade-off first.

| Part                            | Choice                                                                                                                    | Why                                                                                            |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| App                             | Next.js with TypeScript, built as a mobile-first web app that can be installed on the home screen (a progressive web app) | One codebase, no app-store approval needed for launch, works on any Android phone              |
| Styling                         | Tailwind CSS, using the colours and fonts in the design canvas                                                            | Fast to match the designs                                                                      |
| Database, sign-in, file storage | Supabase (Postgres)                                                                                                       | Sign-in, database and access rules in one place; already connected to Claude in this workspace |
| Hosting                         | Vercel                                                                                                                    | Simple deploys from GitHub                                                                     |
| AI (later, optional)            | Claude API                                                                                                                | Not needed at launch; could later reword tips or answer questions                              |
| Background jobs                 | Supabase scheduled functions                                                                                              | Monthly report refreshes, tip updates and reminders                                            |
| Error tracking                  | Sentry (free tier)                                                                                                        | See crashes from real phones                                                                   |

**Later:** a native Android app (with Expo or React Native) once the web app is proven. Most Nigerian smartphone users are on Android, so iPhone can wait.

**Data location:** Supabase has no Nigerian data centre, so data will be stored abroad. Choose the closest region Supabase offers, and confirm with the lawyer what safeguards Nigerian data protection law requires. This is already on the lawyer's list.

## Screens and user flows

The visual reference is the **"Redesign" page** of the [Cashara App Screens design canvas](https://claude.ai/artifact/9kdzTk3Y9svRmWVBhjA769). Match its layout, colours, font, components and illustrations, as summarised in **Design system** below. The "Original: navy + gold" page is kept only for comparison and is no longer the reference. The sample user "Amaka" and all figures there are examples.

### Design system

The look is bright, friendly and light: a warm off-white page, white rounded cards, one bold sans-serif font, a green accent for actions, and a soft colour for each main screen. No large dark blocks.

**Colours**

| Use                                                                     | Colour                                                                                                             |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Page background                                                         | #F3F2EE                                                                                                            |
| Cards and tab bar                                                       | #FFFFFF                                                                                                            |
| Main text and secondary buttons                                         | Ink #0E0F13                                                                                                        |
| Secondary text                                                          | #5D606B (or #4A4D57 on tinted backgrounds)                                                                         |
| Dividers / empty progress                                               | #EEEDE8 / #E4E3DE                                                                                                  |
| Primary buttons, progress, current tab                                  | Green #16D17A with ink text                                                                                        |
| Green text and links                                                    | #0A7A45 (on white), #08572F (on mint)                                                                              |
| Highlight labels ("Biggest impact", "Example"), numbered steps on Build | Violet #5B3DF5 with white text; violet text #4630D0                                                                |
| Screen header colours                                                   | Tips: mint #C9F5DE · Build credit: lilac #E2DBFF · Offers: peach #FFDCC7 · Sign-up: violet #5B3DF5 with white text |
| Other tints for tiles and avatars                                       | Sky #CFE6FF · Lemon #FFF0B3 · Light mint #DDF8EA · Light violet #ECE9FF                                            |
| Status dots (always with a text label)                                  | Needs action #D9480F · Nearly there #E8A100 · Looking good #16A862                                                 |
| Late payment / warning cards                                            | Orange #E8590C; warning cards on peach #FFDCC7 with text #5A2A10                                                   |

Colour is never the only signal: every status also has words. All text meets 4.5:1 contrast.

**Type:** Plus Jakarta Sans only, in weights 400, 600 and 800, self-hosted. Big screen titles 32–36px extra-bold with tight letter-spacing; card titles 15–20px extra-bold; body 14–16px.

**Components**

- **Screen header:** a full-width band in the screen's colour with the title and a one-line subtitle on the left and an illustration on the right. A white card overlaps the bottom of the band by about 44px.
- **Cards:** white, 22–28px rounded corners, no borders or heavy shadows.
- **Tab bar:** a white pill floating above the bottom edge with five tabs, each an icon with its name underneath: Home, Report, Tips, Build, Offers. The current tab has a green pill behind its icon and a bold name.
- **Tappable rows:** factors, accounts, lender searches and questions open in place to show a plain-language explanation and, where useful, a link. A chevron turns when open. Use real buttons with `aria-expanded`.
- **Progress:** segmented bars (tips done, months of history), a score ring on Home, and a score-stage road on Tips (Low → Fair → Good → Great, each stage tappable).
- **Numbered steps:** numbered circles joined by a vertical line, for "Your next steps" and "How it works".
- **Labels:** small rounded labels for categories, "Example", "Biggest impact" and "Coming soon".
- **Buttons:** pill-shaped, at least 48px tall. Main action: green with ink text. Secondary action: ink with white text, or a text link.

**Illustrations:** flat 2D vector, thick dark navy outlines, rounded shapes, no gradients, in the brand colours (lilac, gold, deep green, mint). They show young Nigerian people in everyday clothes. Each has a plain background that exactly matches the header it sits on, and no text. Store them in `public/illustrations/` as 360×480 WebP files of about 15 KB, each with alt text. See `docs/design/illustrations.md` for the current set and the prompt pattern for new ones.

**Content rules shown in the designs:** lead every offer with the total you'll pay; mark sample offers and partners "Example"; never show a Cashara credit score of our own (count tips done instead); say "The lender makes the final decision" on offers.

**User screens**

| Screen                    | Purpose                                                                                                                                                                                                                                                                                                     | Version |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| Welcome and phone sign-in | Phone number and one-time code by SMS                                                                                                                                                                                                                                                                       | 1       |
| Identity and consent      | Identity number entry (BVN or NIN, whichever is set), why it's safe, consent to pull the CRC report                                                                                                                                                                                                         | 1       |
| Home                      | Score on CRC's 300–850 scale, change since last month, next step, what's helping or hurting                                                                                                                                                                                                                 | 1       |
| Report explained          | Tabs for Accounts, Searches and Disputes; each account and search opens to explain it in plain words; month-by-month payment strip; "This isn't mine"                                                                                                                                                       | 1       |
| Dispute                   | Say what's wrong, add a note, track the dispute's status                                                                                                                                                                                                                                                    | 1       |
| Tips                      | Score-stage road (tappable stages), your next steps ranked by impact, the factors shaping your score (each opens to explain it), personalised tips with states: done, in progress, to do                                                                                                                    | 1       |
| Goal picker               | Choose a goal: loan or rent, phone, solar, car, home, business                                                                                                                                                                                                                                              | 1       |
| Settings and privacy      | Profile, consents given, withdraw consent, download or delete my data                                                                                                                                                                                                                                       | 1       |
| Build credit              | Heading for the person's record, months of on-time payments (and towards their goal), how a credit builder works, the partner's credit builder with total, money back and cost ("Tell me when it's ready" until one is live), and starter offers whose lender confirmed they report to CRC every month      | 2       |
| Your offers               | Category tiles, recent searches, your applications (hand-offs and what lenders reported), ways to get more offers; example partners marked "Example"                                                                                                                                                        | 2       |
| Offers by category        | A short search (purpose, amount, term, optional pay and spending), then matched offers with full costs, fit label, "Not yet" reasons; Apply goes to the partner's website after a one-tap consent                                                                                                           | 2       |
| Notifications             | Behind the bell on Home (with a count): report changes (what changed, in plain words), dispute and lender updates, pilot report status, the credit builder list, and monthly tip reminders (never nudges to borrow; can be switched off). In-app now; opt-in texts and WhatsApp for important updates later | 2       |
| Money guides              | Short guides (edited in admin, readable without signing in) and two calculators: total cost of a loan or pay-small-small plan, and a monthly budget. Calculators run on the phone; entries stay on the phone. The budget never suggests how much to borrow                                                  | 1       |
| Premium                   | Optional paid tier: more frequent report refreshes and detailed alerts, paid in app                                                                                                                                                                                                                         | 2       |

**Main flow:** sign in → identity and consent → report pulled → tips generated automatically → home shows score and next tip → user works through the tips → offers unlock.

**Admin screens (Cashara team only)**

- **Tip templates:** write, edit and switch off tip templates, and read the weekly "This isn't right" report. No per-user review.
- **Disputes:** list, status, notes, and the letter prepared for the bureau.
- **Users:** search by phone, see consents and activity. Identity numbers (BVN or NIN) are never shown in full.
- **Partners and products:** add or edit partners, products, eligibility rules and terms.
- **Referrals:** which offers users chose, and status reported back by partners.
- **Money guides:** add, edit, publish and order guides (plain text with simple marks, never HTML). Administrators only; changes go in the audit log.

## Data model

Starting tables. Every table has `id`, `created_at` and `updated_at`. Every user-owned table has `user_id` and a Supabase row-level security rule so users only ever see their own rows.

| Table             | Key fields                                                                                                                           | Notes                                                                        |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| profiles          | full\_name, phone, email, state, employment\_type, pay\_frequency                                                                    | From sign-up; employment and pay are optional                                |
| identity\_checks  | provider, status, id\_type (bvn or nin), id\_hash, id\_last4, name\_match, checked\_at                                               | Store a keyed hash and last 4 digits only, never the full number             |
| consents          | type, wording\_version, wording\_text, granted\_at, withdrawn\_at, ip, device                                                        | One row per consent; never edited, only withdrawn                            |
| credit\_reports   | bureau, pulled\_at, score, score\_band, raw\_report (encrypted), consent\_id                                                         | Raw report encrypted at rest; linked to the consent that allowed it          |
| report\_accounts  | report\_id, account\_type, lender\_name, status, balance, original\_amount, payments\_on\_time, payments\_late, last\_late\_date     | Parsed from each report                                                      |
| report\_enquiries | report\_id, lender\_name, enquiry\_date, purpose                                                                                     | Lender searches                                                              |
| score\_history    | score, recorded\_at                                                                                                                  | One row per pull, for the trend                                              |
| goals             | category, description, target\_date, active                                                                                          | Loans, phones, solar, cars, homes, business                                  |
| tip\_sets         | report\_id, goal\_id, rules\_version, generated\_at                                                                                  | One active set per user, regenerated after each report refresh               |
| tips              | tip\_set\_id, template\_id, order, title, detail, state (to\_do, in\_progress, done), progress\_current, progress\_target, due\_date | Matches the Tips screen; add a tip\_templates table for the template library |
| disputes          | report\_account\_id, reason, user\_note, status, bureau\_reference, resolved\_at                                                     | Prepared by the team, sent to the bureau                                     |
| partners          | name, type, licence\_number, regulator, status                                                                                       | Lenders, stores, solar providers, MFBs                                       |
| products          | partner\_id, category, name, deposit, monthly, term\_months, total\_cost, rules (JSON), active                                       | Shown as offers                                                              |
| referrals         | user\_id, product\_id, consent\_id, status, partner\_reference, fee\_amount                                                          | Every hand-off to a partner needs its own consent                            |
| notifications     | type, title, body, read\_at                                                                                                          | Shown in the app; later SMS or WhatsApp                                      |
| audit\_log        | actor, action, target\_table, target\_id, at                                                                                         | Every admin view or change of personal data                                  |

## Integrations

Each outside service sits behind its own adapter with a common interface, plus a **mock** that returns realistic sample data. The app uses the mock until the real contract is signed, then swaps it with one setting. No screen may call a provider directly.

| Adapter             | Does                                                                            | Likely providers (not yet chosen)                                          | Status                                        |
| ------------------- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------- |
| SMS sign-in codes   | Sends one-time codes                                                            | A provider with reliable Nigerian delivery, such as Termii or Twilio       | Choose before launch                          |
| Identity check      | Verifies the identity number (BVN or NIN, a setting) and matches name and phone | Dojah, Prembly or Smile ID; for NIN, a NIMC-licensed verification provider | Choose before launch; see **Identity number** |
| Credit bureau       | Pulls the report and score with consent, returns structured data                | CRC first; FirstCentral and CreditRegistry later                           | Waiting on the CRC meeting                    |
| AI wording          | Optional, after launch: rewords tips or answers questions                       | Claude API                                                                 | Later                                         |
| Partner offers      | Sends a consented referral, receives status updates                             | One adapter per partner, or a shared format                                | Version 2                                     |
| Messaging           | In-app first; SMS or WhatsApp reminders later                                   | WhatsApp Business API provider                                             | Version 2                                     |
| Payments            | Takes premium subscription payments                                             | A licensed Nigerian payment provider, such as Paystack or Flutterwave      | Mock now                                      |
| Lender pre-approval | Asks a partner whether a user is likely to be approved                          | Each lender's own check, where offered                                     | Mock now                                      |

**Bureau mock:** build three sample users. One with a thin file (one account), one with a mixed record (like Amaka in the designs: one late payment, one account that isn't hers), and one with no file at all. The no-file case matters most, because it's Cashara's main user.

**Pilot import:** until the CRC agreement is live, a person can upload the report they got from CRC themselves (the PDF or photos of a self-enquiry), with a consent to share it. The team types its details in, a second team member checks it against the file and publishes it into the same tables a CRC pull uses (marked as a pilot import). The file is encrypted and kept until the person withdraws that consent or deletes their account. Which ways to get a report sign-up offers is a setting (`CASHARA_REPORT_ROUTES`: `bureau`, `upload`, or both). **Once the CRC agreement is live it is set to `bureau`: Cashara pulls the report with the details people enter, and nobody needs to upload their own report.**

## Tips engine

Cashara gives each user **personalised tips to improve their score**, generated automatically from their report. Nobody on the team checks tips one by one, so the engine must be reliable on its own. **Rules find the facts; pre-written templates turn them into tips.**

**1. Rules (plain code).** From the structured report and the user's goal, calculate:

- late payments in the last 12 months, and when the last one was
- months of on-time history
- open balances and how much of each is left
- accounts in default or written off
- records that don't match the user's details (name, address, phone)
- lender searches in the last 6 months
- no credit history at all
- what the chosen goal needs (for example, a car loan in the mock rules: 12 months of on-time payments)

**2. Tip templates.** Each finding type has a pre-written tip, with blanks filled from the numbers. The team writes and approves the templates once (and the lawyer sees them), not each user's tips.

| Finding                            | Example tip                                                                                        |
| ---------------------------------- | -------------------------------------------------------------------------------------------------- |
| Late payment in the last 12 months | Pay \[lender\] on time for the next \[3\] months. Recent late payments affect your score the most. |
| Record that doesn't match you      | Check the \[account type\] with \[lender\]. If it isn't yours, raise a dispute.                    |
| No credit history                  | Start a record with a small credit builder or a phone payment plan.                                |
| Many lender searches               | Avoid applying to several lenders at once. You've had \[5\] searches in 6 months.                  |
| Account in default                 | Contact \[lender\] to agree a way to repay. Settled accounts look better than unpaid ones.         |
| Goal needs a longer record         | You need \[12\] months of on-time payments for \[car finance\]. You have \[8\].                    |

Tips are ordered by impact. Each has a state (to do, in progress, done) and, where it can, updates itself after each report refresh, for example counting on-time months.

**3. Quality without individual review**

- Automated tests for every finding type and template, including the no-file user.
- A tip is never shown if a blank can't be filled from the report.
- Users can tap "This isn't right" on any tip. These go into a weekly report so the team can fix rules and templates, not individual users' tips.
- Template wording never promises a score, an approval or a loan.

**4. AI (later, optional).** After launch, the Claude API could reword tips more personally or answer users' questions. If added, it gets only the findings (never names, phone numbers, BVNs or NINs), and its output passes the same automatic checks before showing.

**Refresh:** pull the report monthly for users with an active goal or credit builder, and quarterly for everyone else, to control bureau costs.

## Offers engine

**Categories:** loans and rent, phones and laptops, solar and power, cars, homes and mortgages, business finance. Each partner product belongs to one category.

**Eligibility rules** are stored per product as data (JSON), editable in the admin screen without new code. Examples of rule fields: minimum months of on-time history, maximum late payments in 12 months, no accounts in default, minimum verified income, employment type, state.

**Searching.** Each category opens a short "Let's find the best … for you" screen: what it's for, how much, how long to repay (loans), and, optionally, take-home pay and essential spending (used only to show what each offer would leave someone each month; never stored or shared). Results show matching offers, best fit first, with sort (best fit, lowest total, lowest monthly) and a "hide Not yet" filter. A short note links to one tip worth doing first, when there is one.

**Pricing.** A product is either a **plan** (fixed price: deposit plus monthly payments, like a phone plan) or a **loan** (amount and term chosen by the person, a monthly interest rate charged the lender's way, either flat on the full amount or on what's still owed, and an upfront fee). Car and home lenders usually charge on what's still owed; the offer details say which. Monthly payments and totals are always calculated from the product's numbers, never typed, and every offer shows the total first.

**Fit labels.** Compare the person's report with each product's rules:

| Label           | Meaning                                                                                                    |
| --------------- | ---------------------------------------------------------------------------------------------------------- |
| Likely approval | Meets every rule with room to spare                                                                        |
| Good chance     | Meets every rule, but close on one (within 2 months, at the late-payment limit, or within 20 score points) |
| Not yet         | Fails a rule. Show which one, in plain words, and how far away they are ("You have 8 of 12 months")        |

The label is Cashara's estimate, never a decision. Show "The lender makes the final decision" on every offer's detail screen. Rules about things Cashara doesn't collect (income, job, address) aren't guessed: the offer says the lender will ask. Where a lender offers its own check (pre-approval) and the switch is on, the person can ask for it. The switch is **off by default**: the usual way is straight from the offer to the lender's site, and the check only earns its extra step when a lender's full application would leave a mark on the report or takes real effort. When on, a consent names the lender and lists exactly what's sent (name, phone, a summary of the report, the amount and term, and the BVN or NIN typed in only if the lender needs it, never kept). The lender's answer replaces the estimate for 30 days, credited to the lender ("Lender A's check: likely to accept you"), never as an approval. Whether the check shows on the person's report is recorded per lender and shown before they agree.

**Every offer must show:** deposit, monthly payment, term, total you'll pay, the partner's name and licence, and "Cashara may be paid if you take this offer" (on results: "Cashara isn't a lender. We may be paid by partners if you take an offer. The lender makes the final decision.").

**Applying happens on the partner's website.** Apply opens a "You're leaving Cashara" screen naming the partner, saying the lender decides and that Cashara may be paid, with a one-tap consent: Cashara gives the partner only a reference number (CSH-…) so it can report back. Name, phone and report are not sent. The hand-off is recorded with that consent and tracked (went to lender, accepted, not accepted, paid out) from the partner's updates; until partners report back automatically, the team records them in admin. Fees per hand-off are recorded for reporting.

**No lock.** Anyone can search; fit labels show how likely each offer is. A "Not yet" offer has "Make this my goal" in place of Apply, which changes their tips.

## Security, privacy and compliance

The lawyer's advice overrides anything here. Build so these can be changed easily.

**Data protection (Nigeria Data Protection Act 2023)**

- Record every consent with its exact wording and version. Withdrawing consent stops future report pulls and referrals.
- Users can see, download and delete their data from Settings. Deletion removes personal data and keeps only what the law requires, such as consent records and the audit log.
- Set retention periods as settings, filled in once the lawyer confirms them.
- Show the privacy notice before sign-up and link it from every consent.

**Sensitive data**

- Never store a full identity number (BVN or NIN) after the identity check. Keep a keyed hash and the last 4 digits.
- Encrypt raw credit reports at rest, separately from other data.
- Never send names, phone numbers, BVNs or NINs to the AI service.
- Never write personal data to logs or error reports.

**Access**

- Row-level security on every user-owned table.
- Admin accounts need two-step sign-in and named roles: reviewer, support and administrator.
- Log every admin view or change of a user's personal data in the audit log.
- Keep all secrets in environment variables, never in code or the repository.

**Credit reporting**

- Pull a report only with a current consent, and only through a licensed bureau.
- Don't build a separate credit database or score of Cashara's own, so the app can't be mistaken for a bureau.

**Consumer protection**

- No screen says or implies approval. Offers always show total cost and that Cashara may be paid.
- No messages that pressure people to borrow, and no contact with a user's phone contacts, ever.

## Performance and quality

- **Low-end Android first.** Test on a cheap Android phone and on Chrome's slow 3G setting. The home screen should load in under 3 seconds on slow data.
- **Small and light.** Keep each page's download small: no large images, a limited number of fonts and font weights.
- **Patchy connections.** Show the last saved report and tips when offline, with a note saying when it was last updated. Retry failed requests rather than losing what the user typed.
- **Local formats.** Naira with ₦ and commas (₦1,200,000), dates like 12 December 2026, West Africa Time, Nigerian phone numbers (+234).
- **Languages.** English and Naijá (Pidgin). Every sentence lives in `src/i18n/en.ts` and `src/i18n/pcm.ts`; the Pidgin is checked by a fluent reader before launch (`docs/design/pidgin.md`). Hausa, Yorùbá and Igbo can be added later the same way (Hausa needs an extra font for ɓ, ɗ, ƙ, ƴ).
- **Accessible.** Text contrast at least 4.5:1, buttons at least 44px tall, every control labelled for screen readers, works when the phone's text size is increased.
- **Plain English** in every message, including errors, which say what went wrong and what to do next.
- **Tests.** Automated tests for the tip rules and templates, eligibility rules, total-cost calculations and consent checks. These are where a mistake would hurt users most.

## Build order

Each milestone ends with something the founders can click through and check on a phone.

| #   | Milestone                      | Done when                                                                                                                                                                                                                                                                                         |
| --- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Foundations**                | Project set up, deployed to a test address, design colours and fonts in place, the three sample users load from the mocks                                                                                                                                                                         |
| 2   | **Sign-in and consent**        | A user signs in with a phone code (mock), enters their identity number, BVN or NIN as set (mock check), sees and accepts consent; the consent is recorded with its wording                                                                                                                        |
| 3   | **Report and home**            | The bureau mock returns a report; Home and Report screens match the designs for all three sample users, including the no-file user                                                                                                                                                                |
| 4   | **Tips engine**                | Rules produce findings; templates turn them into tips; tests pass for every finding type; the Tips screen matches the designs for all three sample users                                                                                                                                          |
| 5   | **Disputes**                   | A user flags a record; the team sees it in admin, updates its status, and the user sees the change                                                                                                                                                                                                |
| 6   | **Settings and privacy**       | Users can view consents, withdraw one, download their data and delete their account                                                                                                                                                                                                               |
| 7   | **Pilot import**               | The team can upload a self-enquiry report and enter it so pilot users appear in the app                                                                                                                                                                                                           |
| 8   | **Launch readiness**           | Every item under **Must be confirmed before launch** is answered and applied (including which identity number to use); real SMS, identity and bureau adapters switched on; `CASHARA_REPORT_ROUTES` set to `bureau` so the upload route is off; security checklist passed; lawyer's points applied |
| 9   | **Offers (version 2)**         | Partners and products editable in admin; searching shows fit labels and full costs; the hand-off to a partner's website needs consent and is tracked                                                                                                                                              |
| 10  | **Credit builder (version 2)** | The partner product is shown, and sign-up hands off to the partner with consent                                                                                                                                                                                                                   |
| 11  | Pre-approval and alerts        | The pre-approval mock returns a result that replaces the fit label; report changes and reminders appear as notifications                                                                                                                                                                          |
| 12  | Money guides and calculators   | Guides can be edited in admin; the loan cost and budget calculators give correct totals in tests                                                                                                                                                                                                  |
| 13  | Premium and payments           | **On hold** (December 2026) until CRC's price per pull and refresh limits are known, and the lawyer has seen the subscription terms (`docs/LAUNCH.md` → Premium). When planned: a user can subscribe through the payment mock, premium features switch on, and they can cancel                    |
| 14  | Feature switches               | Every partner-dependent feature can be turned on or off in admin without new code                                                                                                                                                                                                                 |
| 15  | English and Pidgin             | People can choose English or Naijá (Pidgin) on Welcome or in Settings; every user screen, tip, guide and notification has both; Pidgin is switched on in admin only once a fluent reader has checked it; consents stay in approved English until the lawyer approves Pidgin                       |

Every milestone can be built now using mocks. Only switching a partner feature on for real users waits on that partner's signed contract and the lawyer's sign-off.

## Open decisions

### Must be confirmed before launch

The app enforces this list: with `CASHARA_ENVIRONMENT=live`, sign-up stays closed until every line in **Team admin → Launch** is green. How to get each line green: `docs/LAUNCH.md`. Every draft wording and the lawyer's questions: the legal review pack (a shareable doc, linked from `docs/LAUNCH.md`).

Cashara is built so these can be answered late: each is a setting or placeholder, not something baked into the code. **No real user signs up until every item here is confirmed in writing and this list is updated.**

**Identity number (BVN or NIN).** The app collects one identity number to find the person's credit report at the bureau, to confirm the person is who they say before their report is pulled, and to stop one person opening several accounts (through a keyed hash). Which number it asks for is a setting (`CASHARA_IDENTITY_NUMBER`: `bvn` or `nin`), and the screens, consent wording and identity check follow it. Before launch, confirm:

- **BVN access under the CBN's March 2026 circular.** Reports say a CBN circular of 12 March 2026, in force from 1 May 2026, limits access to the BVN database to CBN-licensed institutions, with exceptions only by CBN approval. Cashara is not a lender and may not hold a CBN licence. The lawyer must confirm from the circular itself whether Cashara can verify BVNs at all, directly or through an identity-check provider, and on what terms.
- **NIBSS iGree consent.** Since 2023, BVN checks need the holder's consent through NIBSS's iGree system (a one-time code to the BVN phone). Confirm whether this applies to Cashara's flow and how it fits the sign-up screens.
- **Passing an identity number to CRC.** Whether Cashara may pass a BVN (or NIN) to CRC with the person's written consent, under the Credit Reporting Act 2017, without itself accessing the BVN database.
- **What CRC needs.** Whether CRC can find a person's report by NIN, or by name, date of birth and phone, without a BVN. If it can, the "collect the minimum" principle means Cashara should not ask for the BVN.
- **Storing the hash and last 4 digits.** Whether a keyed hash and the last 4 digits still count as BVN (or NIN) data, and whether they must then be stored in Nigeria (the CBN's BVN framework requires BVN data to be stored in Nigeria).
- **NIN rules.** If NIN is used: NIMC's rules for verification, which licensed provider to use, and the consent needed.
- **Fallback.** If neither identifier can be used, the pilot import (person shares their own CRC self-enquiry report) becomes the main route.

These sit with the lawyer (legal questions) and the CRC meeting (what CRC accepts). Sources found so far are news and law-firm summaries; the lawyer should work from the CBN, NIBSS and NIMC texts.

**For the founders**

- ~~Which company sits behind Cashara~~ **Decided: Cardozer Global Ltd (RC 1882957).** It's named on the consent screens, privacy notice and the letter to CRC. The lawyer still approves the final wording. Cashara's live database goes in the Cardozer organisation on Supabase.
- Whether cashara.ng and the social handles are secured.
- Team admin accounts on work emails: once the domain exists, create each team member's account on their work email and switch off the test accounts made with personal emails (`staff_members.active = false`). Turn on leaked-password protection in Supabase Auth.
- A second team account before any pilot report is published: a report a person shares must be typed in by one team member and checked and published by a different one. The full pilot flow (upload → type in → second-person publish) still needs testing on a phone once that account exists.
- Which identity-check and SMS providers to use, after comparing prices (depends on the identity-number answers above).
- Who handles disputes and support messages, and who approves the tip templates.

**For the lawyer**

- Approved wording for each consent: report pull, referral to a partner, marketing messages.
- Whether storing data outside Nigeria is allowed, and what safeguards it needs.
- How long each type of data may be kept.
- Whether automated tips need any wording or disclaimer so they don't count as regulated financial advice.
- Whether the offers and referral features need any registration or licence.

**Waiting on partners**

- CRC: access route, data format, refresh limits and price, and which identifiers it accepts to find a report (BVN, NIN, or name, date of birth and phone).
- Credit-builder partner and first offer partners, with their eligibility rules and fees.

## How to hand this to Claude Code

1. **Create a new empty GitHub repository** called `cashara`, and connect it to Claude Code.
2. **Export this doc as Markdown** and save it in the repository as `docs/SPEC.md`.
3. **Give Claude Code this first message:**

> Read docs/SPEC.md. It is the build spec for Cashara. Then create a CLAUDE.md that summarises the product principles, tech stack and build rules from the spec, so every future session follows them. Then propose a plan for Milestone 1 only, and wait for my OK before building. The visual reference is the design canvas linked in the spec. Use mocks for every outside service. Never commit secrets.

4. **Work one milestone at a time.** After each one, open the test address on your phone and check the "Done when" column before moving on.
5. **Keep the spec current.** When a decision is made (a provider chosen, the lawyer's answers, a partner signed), update this doc and ask Claude Code to re-read it.

You don't need to code, but someone should review each milestone on a real phone, and the lawyer should see the consent wording before real users sign up.
