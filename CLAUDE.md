# CLAUDE.md — Cashara

Cashara is a credit-health app for Nigerians. It explains a person's credit report in plain language, gives personalised tips to improve their credit, and, when they're ready, matches them with offers from licensed partners. **Cashara never lends money and never sells user data.**

The full build spec is `docs/SPEC.md`. Read it at the start of any milestone. If this file and the spec disagree, **the spec wins**; flag the conflict and update this file. The lawyer's advice overrides both.

## Product principles (non-negotiable)

If a request conflicts with any of these, **stop and flag it** before writing code.

1. **Cashara never lends and never holds money.** Partners hold licences, funds and credit risk. The only money Cashara takes is premium subscriptions, through a licensed payment provider.
2. **Consent before every credit report pull.** Record who consented, to what, when, and the exact wording and version shown. Withdrawing consent stops future pulls and referrals.
3. **Collect the minimum.** No data the current feature doesn't need. Never sell or share data without explicit consent.
4. **Plain language everywhere.** No jargon. A secondary-school reader must understand every screen, including error messages (say what went wrong and what to do next).
5. **Show the total cost.** Every offer shows deposit, monthly payment, term, total you'll pay, partner name and licence, and "Cashara may be paid if you take this offer."
6. **Lenders decide, Cashara advises.** No screen may say or imply that someone is approved. Fit labels are estimates; offer detail screens say "The lender makes the final decision."
7. **Sample data stays labelled.** Anything not real (example offers, placeholder partners, mock users) is visibly marked as an example.
8. **Built for Nigerian phones and networks.** Low-end Android, slow or patchy data, naira formatting, West Africa Time.

Also never: pressure people to borrow; touch a user's phone contacts; build Cashara's own credit score or credit database (we must not look like a bureau); promise a score, approval or loan in any wording.

## Tech stack

| Part                    | Choice                                                          |
| ----------------------- | --------------------------------------------------------------- |
| App                     | Next.js (App Router) + TypeScript, mobile-first installable PWA |
| Styling                 | Tailwind CSS with the design tokens below                       |
| Database, auth, storage | Supabase (Postgres) with row-level security                     |
| Hosting                 | Vercel (test deploys from GitHub)                               |
| Background jobs         | Supabase scheduled functions                                    |
| Error tracking          | Sentry (free tier), with personal data scrubbed                 |
| AI (later, optional)    | Claude API — only findings, never names, phones, BVNs or NINs   |

Not in scope now: native iOS/Android apps, lending, holding customer money. Propose stack changes only with the trade-off explained first.

## Design

Visual reference: the **"Redesign" page** of the Cashara App Screens design canvas linked in `docs/SPEC.md`. Match its layout, spacing, components and illustrations. The "Original: navy + gold" page is superseded: don't build from it. Full design system: `docs/SPEC.md` → "Design system". "Amaka" and every figure there are examples.

- Feel: bright, friendly and light: off-white page, white rounded cards, green for actions, a soft colour per screen. **No large dark blocks.**
- Colours: page `#F3F2EE`, cards `#FFFFFF`, ink text `#0E0F13`, secondary text `#5D606B`, dividers `#EEEDE8`, empty progress `#E4E3DE`. Primary buttons, progress and current tab are green `#16D17A` with ink text; green text and links are `#0A7A45`. Highlight labels and Build's numbered steps are violet `#5B3DF5`; violet text is `#4630D0`. Screen headers: Tips mint `#C9F5DE`, Build lilac `#E2DBFF`, Offers peach `#FFDCC7`, Sign-up violet `#5B3DF5`. Tints: sky `#CFE6FF`, lemon `#FFF0B3`, light mint `#DDF8EA`, light violet `#ECE9FF`. Status dots: needs action `#D9480F`, nearly there `#E8A100`, looking good `#16A862`, always with a text label.
- Font: **Plus Jakarta Sans** only, weights 400/600/800, self-hosted with `next/font`. No other fonts or weights.
- Layout: 390px-wide phone first.
  - Screen header: a coloured band with the title and subtitle on the left and an illustration on the right, with a white card overlapping it by about 44px.
  - Cards have 22–28px corners. Buttons are pills at least 48px tall.
  - The floating white tab bar has an icon **and a name** for each tab (Home, Report, Tips, Build, Offers); the current tab has a green pill.
- Interaction: factors, accounts, searches, questions and score stages can all be tapped. Each opens in place with a plain explanation, using real buttons with `aria-expanded`.
- Illustrations: flat vector with thick navy outlines, young Nigerian people, no text, and a background matching the header exactly. They're kept in `public/illustrations/` as about 15 KB WebP files with alt text; prompts are in `docs/design/illustrations.md`. Don't draw stand-in illustrations in code when a real one is planned: use the existing set or leave a placeholder.
- Accessibility: contrast ≥ 4.5:1, touch targets ≥ 44px, every control labelled, works with enlarged text. Real `<button>`/`<a>`/`<label>` elements.

## Build rules

**Work one milestone at a time.** Follow the build order in `docs/SPEC.md`. Propose a plan for each milestone and wait for the user's OK before building. Each milestone ends with something the founders can click through on a phone; check its "Done when" column before calling it done.

**Integrations — adapters and mocks only.**

- Every outside service (SMS, identity check, credit bureau, partner offers, pre-approval, payments, messaging, AI) sits behind its own adapter with a typed common interface, plus a **mock** returning realistic sample data.
- **Use the mock for every outside service.** Swapping to a real provider is one setting (environment variable / admin switch), never a code change in screens.
- **No screen or component may call a provider directly** — only through the adapter.
- Partner-dependent features (bureau, credit builder, offers, pre-approval, payments) sit behind **feature switches** controlled from admin.
- Bureau mock has three sample users: **thin file** (one account), **mixed record** (like Amaka: one late payment, one account that isn't hers), and **no file** (the most important case).

**Data.**

- Every table has `id`, `created_at`, `updated_at`. Every user-owned table has `user_id` and an RLS policy so users only see their own rows. Schema changes go in versioned migrations under `supabase/migrations/`.
- **Identity number is a setting:** `CASHARA_IDENTITY_NUMBER` = `bvn` or `nin`. Never hard-code BVN in screens, wording or logic; use the helpers in `src/lib/identity-number.ts`. Which one is used must be confirmed before launch (`docs/SPEC.md` → Must be confirmed before launch).
- Never store a full identity number: keep a keyed hash (with a secret pepper) and the last 4 digits only. Admin screens never show them in full.
- Consent rows are never edited, only marked withdrawn. Every report pull and every referral links to its consent.
- Raw credit reports are encrypted at rest, separately from other data.
- Every admin view or change of personal data writes to `audit_log`. Admin needs two-step sign-in and named roles (reviewer, support, administrator).
- Retention periods are settings, not hard-coded.

**Secrets and logging.**

- **Never commit secrets.** All keys live in environment variables. Commit only `.env.example` with placeholder values; `.env*` (except the example) is git-ignored. Check `git diff --staged` for keys before every commit.
- Never write personal data (names, phones, BVNs, NINs, report contents) to logs, error reports or analytics.

**Tips and offers engines.**

- Tips: plain-code rules produce findings; pre-written templates turn findings into tips. A tip is never shown if any blank can't be filled. Template wording never promises a score, approval or loan. Users can tap "This isn't right".
- Offers: eligibility rules are JSON data per product, editable in admin. Fit labels: Likely approval / Good chance / Not yet (with the reason and distance, e.g. "You have 8 of 12 months"). Totals are calculated from product numbers and checked.
- Referrals: nothing goes to a partner until the user gives a specific consent naming that partner and what is shared.

**Languages.** English and Naijá (Pidgin). No sentence is written in a screen: every word people see lives in `src/i18n/en.ts`, with the same sentence in `src/i18n/pcm.ts` (the type checker and `src/i18n/i18n.test.ts` refuse a missing sentence or a mismatched `{blank}`). Server code reads them with `getMessages()` (`src/server/i18n.ts`); client components get the part they need as a prop; domain functions take the words as a last parameter that defaults to English. Fill blanks with `say()`. Tips have Pidgin templates (`TIP_TEMPLATES_PCM`), guides have a Pidgin version per slug, and notifications the database writes are put into Pidgin by `notification_wording`. Pidgin is offered only while its switch is on; on the live app that needs the "Pidgin checked" launch item. Consents, the privacy notice and the CRC letter stay in approved English. Word list and rules: `docs/design/pidgin.md`. Team admin stays English.

**Local formats.** Naira as `₦1,200,000`; dates as `12 December 2026`; time zone `Africa/Lagos` (WAT); phones as `+234`. Use shared formatting helpers — never format by hand in components.

**Performance.** Home loads in under 3s on Chrome's slow 3G. Keep pages small: no large images, minimal JS, limited fonts. Show the last saved report and tips when offline, with a "last updated" note. Retry failed requests without losing what the user typed.

**Tests.** Automated tests are required for: tip rules and templates (every finding type, including the no-file user), eligibility rules and fit labels, total-cost calculations, consent checks, and formatting helpers. Run lint, type-check and tests before every commit.

**Commands.** `pnpm dev` runs the app. Before every commit, run `pnpm check` (lint, type-check and unit tests), and run `pnpm test:db` whenever `supabase/` changes: it applies the migrations to a throwaway local Postgres and checks row-level security and the consent rules. Keep TypeScript on 6.x until the lint tooling supports 7.

**Sign-in.** Supabase Auth makes and checks the phone codes; it calls our Send SMS hook (`/api/hooks/send-sms`, signed with `SEND_SMS_HOOK_SECRET`) and the text goes out through the SMS adapter. With the SMS mock, texts land in the `example_sms_inbox` table and the code screen shows them, labelled as a test build. Use `createUserClient()` (row-level security applies) to read a person's data, and `createAdminClient()` only on the server for writes people can't make themselves. Pages that depend on the signed-in person use `export const dynamic = "force-dynamic"`.

**Where things live.** Outside services are in `src/server/adapters/<service>/` (`types.ts` and `mock.ts`) and are reached only through `getAdapters()`. Which provider each service uses is set in `src/server/config.ts` from env vars. Partner features (offers, credit builder, lender checks, premium) are switched in Team admin → Switches: they live in `feature_switches`, are read with `getFeatures()` (`src/server/features.ts`, all off if unreadable), and change only through `staff_set_feature` (administrators, with a reason, kept in `feature_switch_changes`). On the live app a feature can't go on while its service is the mock. Formatting helpers are in `src/lib/format.ts`; the error-report scrubber is in `src/lib/scrub.ts`; design tokens are in `src/app/globals.css`. Money guides: the text format and admin checks are in `src/domain/guides/`, the calculators in `src/domain/calculators/` (they reuse the offer cost sums), and guides live in the `guides` table. Tip rules and templates are in `src/domain/tips/`; dispute steps, reasons and the CRC letter in `src/domain/disputes/`. Pilot uploads: the entry checks are in `src/domain/pilot/`, file storage (encrypted, private `pilot-reports` bucket) in `src/server/pilot.ts`; `CASHARA_REPORT_ROUTES` chooses bureau and/or upload, and goes to `bureau` once CRC is live. Team screens are under `src/app/admin/` and every page calls `requireStaff()` (two-step sign-in, active `staff_members` row) and logs views with `logView()`; team changes go through the `staff_*` database functions, which check the role and write `audit_log`.

**Launch.** `CASHARA_ENVIRONMENT=live` keeps sign-up closed until every launch check passes (`src/domain/launch/checks.ts`, Team admin → Launch). Live set-up, keys and CRC questions: `docs/LAUNCH.md`. A new real provider must pass the shared contract tests in `src/server/adapters/contracts.ts` before its setting can be switched on.

**Git.** Small, focused commits with clear messages. Don't open pull requests unless asked.

## Open decisions (don't guess — use placeholders and flag)

**Must be confirmed before launch** (see `docs/SPEC.md`): whether Cashara may use the BVN at all under the CBN's March 2026 circular, NIBSS iGree consent, whether CRC accepts a NIN or other identifiers, and whether the hash and last 4 digits must be stored in Nigeria. No real user signs up until these are answered.

Company behind Cashara: **Cardozer Global Ltd (RC 1882957)**, set in `src/content/legal.ts` (decided). Still open: final consent wording (lawyer); data-location safeguards; retention periods; SMS, identity and bureau providers; partner terms. Put placeholder consent wording behind a version number so the approved text can be swapped in.
