# Cashara App Build Spec

Dec 9, 2026 · @Philip

## Summary

Cashara is a credit-health app for Nigerians. It shows people their credit report in plain language, gives them a plan to build or improve their credit, and, when they're ready, matches them with offers from licensed partners. **Cashara never lends money and never sells user data.**

**Build first (version 1, the app launch):**

- Sign-up with phone number, identity check (BVN) and recorded consent
- Credit health home: score, next step, what's helping or hurting
- Credit report explained, with a way to flag records that look wrong
- Personal credit plan with tracked steps
- An admin dashboard for the Cashara team to review plans and disputes

**Build next (version 2, as partners sign):** credit builder, offers by category (loans, phones, solar, cars, homes, business), referral tracking, alerts.

**Out of scope for now:** lending of any kind, holding customer money, a native iPhone or Android app, credit cards, investments, insurance, and anything that needs a partner who hasn't signed.

**Until partners sign, every integration runs on a mock** with realistic sample data, so the whole app can be built, tested and demonstrated now.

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

| Part | Choice | Why |
| --- | --- | --- |
| App | Next.js with TypeScript, built as a mobile-first web app that can be installed on the home screen (a progressive web app) | One codebase, no app-store approval needed for launch, works on any Android phone |
| Styling | Tailwind CSS, using the colours and fonts in the design canvas | Fast to match the designs |
| Database, sign-in, file storage | Supabase (Postgres) | Sign-in, database and access rules in one place; already connected to Claude in this workspace |
| Hosting | Vercel | Simple deploys from GitHub |
| AI for plan wording | Claude API | Turns rule-based findings into plain-language plans |
| Background jobs | Supabase scheduled functions | Monthly report refreshes and reminders |
| Error tracking | Sentry (free tier) | See crashes from real phones |

**Later:** a native Android app (with Expo or React Native) once the web app is proven. Most Nigerian smartphone users are on Android, so iPhone can wait.

**Data location:** Supabase has no Nigerian data centre, so data will be stored abroad. Choose the closest region Supabase offers, and confirm with the lawyer what safeguards Nigerian data protection law requires. This is already on the lawyer's list.

## Screens and user flows

The visual reference is the [Cashara App Screens design canvas](https://claude.ai/artifact/9kdzTk3Y9svRmWVBhjA769). Match its layout, colours (navy #14213D, gold #F2A900, background #F5F7F4, blue #506C9B) and fonts (DM Serif Display for headings, Figtree for text). The sample user "Amaka" and all figures there are examples.

**User screens**

| Screen | Purpose | Version |
| --- | --- | --- |
| Welcome and phone sign-in | Phone number and one-time code by SMS | 1 |
| Identity and consent | BVN entry, why it's safe, consent to pull the CRC report | 1 |
| Home | Score on CRC's 300–850 scale, change since last month, next step, what's helping or hurting | 1 |
| Report explained | Summary counts, each account in plain words, lender searches, "This isn't mine" | 1 |
| Dispute | Say what's wrong, add a note, track the dispute's status | 1 |
| My plan | Goal, progress, steps with states: done, in progress, to do | 1 |
| Goal picker | Choose a goal: loan or rent, phone, solar, car, home, business | 1 |
| Settings and privacy | Profile, consents given, withdraw consent, download or delete my data | 1 |
| Build credit | Partner credit-builder product, "Tell me when it's ready" until live | 2 |
| Ready for credit | Category grid, locked until the plan's steps are done | 2 |
| Offers by category | Matched offers with full costs, fit label, "Not yet" reasons | 2 |
| Notifications | Report changes, reminders, plan updates | 2 |

**Main flow:** sign in → identity and consent → report pulled → plan drafted and reviewed → home shows score and next step → user works through the plan → offers unlock.

**Admin screens (Cashara team only)**

- **Plan review queue:** see each AI-drafted plan beside the report, edit it, approve or send back.
- **Disputes:** list, status, notes, and the letter prepared for the bureau.
- **Users:** search by phone, see consents and activity. BVNs are never shown in full.
- **Partners and products:** add or edit partners, products, eligibility rules and terms.
- **Referrals:** which offers users chose, and status reported back by partners.

## Data model

Starting tables. Every table has `id`, `created_at` and `updated_at`. Every user-owned table has `user_id` and a Supabase row-level security rule so users only ever see their own rows.

| Table | Key fields | Notes |
| --- | --- | --- |
| profiles | full\_name, phone, email, state, employment\_type, pay\_frequency | From sign-up; employment and pay are optional |
| identity\_checks | provider, status, bvn\_hash, bvn\_last4, name\_match, checked\_at | Store a hash and last 4 digits only, never the full BVN |
| consents | type, wording\_version, wording\_text, granted\_at, withdrawn\_at, ip, device | One row per consent; never edited, only withdrawn |
| credit\_reports | bureau, pulled\_at, score, score\_band, raw\_report (encrypted), consent\_id | Raw report encrypted at rest; linked to the consent that allowed it |
| report\_accounts | report\_id, account\_type, lender\_name, status, balance, original\_amount, payments\_on\_time, payments\_late, last\_late\_date | Parsed from each report |
| report\_enquiries | report\_id, lender\_name, enquiry\_date, purpose | Lender searches |
| score\_history | score, recorded\_at | One row per pull, for the trend |
| goals | category, description, target\_date, active | Loans, phones, solar, cars, homes, business |
| plans | report\_id, goal\_id, status (draft, in\_review, approved, sent), drafted\_by, reviewed\_by, approved\_at | One active plan per user |
| plan\_steps | plan\_id, order, title, detail, state (to\_do, in\_progress, done), progress\_current, progress\_target, due\_date | Matches the plan screen |
| disputes | report\_account\_id, reason, user\_note, status, bureau\_reference, resolved\_at | Prepared by the team, sent to the bureau |
| partners | name, type, licence\_number, regulator, status | Lenders, stores, solar providers, MFBs |
| products | partner\_id, category, name, deposit, monthly, term\_months, total\_cost, rules (JSON), active | Shown as offers |
| referrals | user\_id, product\_id, consent\_id, status, partner\_reference, fee\_amount | Every hand-off to a partner needs its own consent |
| notifications | type, title, body, read\_at | Shown in the app; later SMS or WhatsApp |
| audit\_log | actor, action, target\_table, target\_id, at | Every admin view or change of personal data |

## Integrations

Each outside service sits behind its own adapter with a common interface, plus a **mock** that returns realistic sample data. The app uses the mock until the real contract is signed, then swaps it with one setting. No screen may call a provider directly.

| Adapter | Does | Likely providers (not yet chosen) | Status |
| --- | --- | --- | --- |
| SMS sign-in codes | Sends one-time codes | A provider with reliable Nigerian delivery, such as Termii or Twilio | Choose before launch |
| Identity check | Verifies BVN and matches name and phone | Dojah, Prembly or Smile ID | Choose before launch |
| Credit bureau | Pulls the report and score with consent, returns structured data | CRC first; FirstCentral and CreditRegistry later | Waiting on the CRC meeting |
| AI wording | Turns plan findings into plain-language text | Claude API | Ready to build |
| Partner offers | Sends a consented referral, receives status updates | One adapter per partner, or a shared format | Version 2 |
| Messaging | In-app first; SMS or WhatsApp reminders later | WhatsApp Business API provider | Version 2 |

**Bureau mock:** build three sample users. One with a thin file (one account), one with a mixed record (like Amaka in the designs: one late payment, one account that isn't hers), and one with no file at all. The no-file case matters most, because it's Cashara's main user.

**Pilot import:** until the CRC agreement is live, the team needs a way to upload a report a user shared themselves (a PDF from CRC's self-enquiry) and enter its details by hand into the same tables.

## Credit plan engine

The engine must work for a handful of users now and for millions later. **Rules find the facts; AI only writes the words.**

**1. Rules (plain code, no AI).** From the structured report and the user's goal, calculate:

- late payments in the last 12 months, and when the last one was
- months of on-time history
- open balances and how much of each is left
- accounts in default or written off
- records that don't match the user's details (name, address, phone)
- number of lender searches in the last 6 months
- what the chosen goal needs (for example, a car loan in the mock rules: 12 months of on-time payments)

The output is a list of findings and draft steps, each with a type, the numbers behind it and a priority.

**2. AI wording.** Send only the findings to the Claude API, never names, phone numbers or BVNs. Ask for each step's title and a one- or two-sentence explanation in plain English. Keep the prompt and examples in version control.

**3. Automatic checks before anything is shown.** Reject and send for review if the text:

- mentions an account, amount or date not in the findings
- promises a score, an approval or a loan
- gives legal or tax advice
- is longer than the screen allows

**4. Human review.**

| Stage | Review |
| --- | --- |
| Pilot and early launch | Every plan, in the admin review queue |
| Growing | Only flagged plans, plus a random 10% sample |
| At scale | Exceptions only, plus a random 1–2% weekly audit |

Make the review level a setting the team can change without new code. Users can tap "This isn't right" on any step, which sends it back to the queue.

**Refresh:** pull the report monthly for users with an active plan or credit builder, and quarterly for everyone else, to control bureau costs.

## Offers engine (version 2)

**Categories:** loans and rent, phones and laptops, solar and power, cars, homes and mortgages, business finance. Each partner product belongs to one category.

**Eligibility rules** are stored per product as data (JSON), editable in the admin screen without new code. Examples of rule fields: minimum months of on-time history, maximum late payments in 12 months, no accounts in default, minimum verified income, employment type, state.

**Fit labels.** Compare the user's findings with each product's rules:

| Label | Meaning |
| --- | --- |
| Likely approval | Meets every rule with room to spare |
| Good chance | Meets every rule, but close on one or more |
| Not yet | Fails a rule. Show which one, in plain words, and how far away they are ("You have 8 of 12 months") |

The label is Cashara's estimate, never a decision. Show "The lender makes the final decision" on every offer's detail screen. In phase 4, replace the estimate with the lender's own check where partners offer one.

**Every offer must show:** deposit, monthly payment, term, total you'll pay, the partner's name and licence, and the line "Cashara may be paid if you take this offer." Calculate the total from the product's numbers and check it adds up.

**Referrals.** Nothing goes to a partner until the user taps to continue and gives a specific consent naming that partner and what will be shared. Record the referral, then track its status (sent, approved, declined, funded) from the partner's updates. Fees per referral are recorded for reporting.

**Unlocking.** The "Ready for credit" grid stays locked until the plan's earlier steps are done. A "Not yet" offer offers to add that goal to the plan instead of applying.

## Security, privacy and compliance

The lawyer's advice overrides anything here. Build so these can be changed easily.

**Data protection (Nigeria Data Protection Act 2023)**

- Record every consent with its exact wording and version. Withdrawing consent stops future report pulls and referrals.
- Users can see, download and delete their data from Settings. Deletion removes personal data and keeps only what the law requires, such as consent records and the audit log.
- Set retention periods as settings, filled in once the lawyer confirms them.
- Show the privacy notice before sign-up and link it from every consent.

**Sensitive data**

- Never store a full BVN after the identity check. Keep a hash and the last 4 digits.
- Encrypt raw credit reports at rest, separately from other data.
- Never send names, phone numbers or BVNs to the AI service.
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
- **Patchy connections.** Show the last saved report and plan when offline, with a note saying when it was last updated. Retry failed requests rather than losing what the user typed.
- **Local formats.** Naira with ₦ and commas (₦1,200,000), dates like 12 December 2026, West Africa Time, Nigerian phone numbers (+234).
- **Accessible.** Text contrast at least 4.5:1, buttons at least 44px tall, every control labelled for screen readers, works when the phone's text size is increased.
- **Plain English** in every message, including errors, which say what went wrong and what to do next.
- **Tests.** Automated tests for the plan rules, eligibility rules, total-cost calculations and consent checks. These are where a mistake would hurt users most.

## Build order

Each milestone ends with something the founders can click through and check on a phone.

| # | Milestone | Done when |
| --- | --- | --- |
| 1 | **Foundations** | Project set up, deployed to a test address, design colours and fonts in place, the three sample users load from the mocks |
| 2 | **Sign-in and consent** | A user signs in with a phone code (mock), enters a BVN (mock check), sees and accepts consent; the consent is recorded with its wording |
| 3 | **Report and home** | The bureau mock returns a report; Home and Report screens match the designs for all three sample users, including the no-file user |
| 4 | **Plan engine and review** | Rules produce findings; AI drafts the wording; checks run; the plan appears in the admin queue; once approved, it shows on My plan |
| 5 | **Disputes** | A user flags a record; the team sees it in admin, updates its status, and the user sees the change |
| 6 | **Settings and privacy** | Users can view consents, withdraw one, download their data and delete their account |
| 7 | **Pilot import** | The team can upload a self-enquiry report and enter it so pilot users appear in the app |
| 8 | **Launch readiness** | Real SMS, identity and bureau adapters switched on; security checklist passed; lawyer's points applied |
| 9 | **Offers (version 2)** | Partners and products editable in admin; category screens show fit labels and full costs; referrals need consent and are tracked |
| 10 | **Credit builder (version 2)** | The partner product is shown, and sign-up hands off to the partner with consent |

Milestones 1 to 7 need no signed partners and can start now.

## Open decisions

**For the founders**

- Which company sits behind Cashara: Tamora Industries Nigeria Ltd or the new company? This goes on the consent screens and privacy notice.
- Whether cashara.ng and the social handles are secured.
- Which identity-check and SMS providers to use, after comparing prices.
- Who on the team reviews plans during the pilot.

**For the lawyer**

- Approved wording for each consent: report pull, referral to a partner, marketing messages.
- Whether storing data outside Nigeria is allowed, and what safeguards it needs.
- How long each type of data may be kept.
- Whether fully automated plans at scale need extra safeguards.
- Whether the offers and referral features need any registration or licence.

**Waiting on partners**

- CRC: access route, data format, refresh limits and price.
- Credit-builder partner and first offer partners, with their eligibility rules and fees.

## How to hand this to Claude Code

1. **Create a new empty GitHub repository** called `cashara`, and connect it to Claude Code.
2. **Export this doc as Markdown** and save it in the repository as `docs/SPEC.md`.
3. **Give Claude Code this first message:**

> Read docs/SPEC.md. It is the build spec for Cashara. Then create a CLAUDE.md that summarises the product principles, tech stack and build rules from the spec, so every future session follows them. Then propose a plan for Milestone 1 only, and wait for my OK before building. The visual reference is the design canvas linked in the spec. Use mocks for every outside service. Never commit secrets.

4. **Work one milestone at a time.** After each one, open the test address on your phone and check the "Done when" column before moving on.
5. **Keep the spec current.** When a decision is made (a provider chosen, the lawyer's answers, a partner signed), update this doc and ask Claude Code to re-read it.

You don't need to code, but someone should review each milestone on a real phone, and the lawyer should see the consent wording before real users sign up.
