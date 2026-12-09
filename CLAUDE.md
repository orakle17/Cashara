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

| Part | Choice |
| --- | --- |
| App | Next.js (App Router) + TypeScript, mobile-first installable PWA |
| Styling | Tailwind CSS with the design tokens below |
| Database, auth, storage | Supabase (Postgres) with row-level security |
| Hosting | Vercel (test deploys from GitHub) |
| Background jobs | Supabase scheduled functions |
| Error tracking | Sentry (free tier), with personal data scrubbed |
| AI (later, optional) | Claude API — only findings, never names, phones or BVNs |

Not in scope now: native iOS/Android apps, lending, holding customer money. Propose stack changes only with the trade-off explained first.

## Design

Visual reference: the **Cashara App Screens** design canvas linked in `docs/SPEC.md`. Match its layout, spacing and components. "Amaka" and every figure there are examples.

- Colours: navy `#14213D` (text, dark cards), gold `#F2A900` (primary buttons, score arc), background `#F5F7F4`, blue `#506C9B` (links, labels). Supporting tones from the canvas: surface `#FCFCFA`, border `#D5DCD3`, muted text `#4A5568`, blue tint `#E3E9F3`; status pills — helping `#2F6B4B` on `#E1F0E7`, hurting `#8A4B00` on `#FBEBC8`, building `#3B5277` on `#E3E9F3`.
- Fonts: **DM Serif Display** (headings, score, logo; one weight) and **Figtree** (text; 400/500/600/700 only). Self-host via `next/font` — no other fonts or weights.
- Layout: 390px-wide phone first, rounded cards (16–22px radius), pill buttons, bottom tab bar (Home, Report, Tips, Build, Offers).
- Accessibility: contrast ≥ 4.5:1, touch targets ≥ 44px, every control labelled, works with enlarged text. Real `<button>`/`<a>`/`<label>` elements.

## Build rules

**Work one milestone at a time.** Follow the build order in `docs/SPEC.md`. Propose a plan for each milestone and wait for the user's OK before building. Each milestone ends with something the founders can click through on a phone; check its "Done when" column before calling it done.

**Integrations — adapters and mocks only.**
- Every outside service (SMS, identity/BVN, credit bureau, partner offers, pre-approval, payments, messaging, AI) sits behind its own adapter with a typed common interface, plus a **mock** returning realistic sample data.
- **Use the mock for every outside service.** Swapping to a real provider is one setting (environment variable / admin switch), never a code change in screens.
- **No screen or component may call a provider directly** — only through the adapter.
- Partner-dependent features (bureau, credit builder, offers, pre-approval, payments) sit behind **feature switches** controlled from admin.
- Bureau mock has three sample users: **thin file** (one account), **mixed record** (like Amaka: one late payment, one account that isn't hers), and **no file** (the most important case).

**Data.**
- Every table has `id`, `created_at`, `updated_at`. Every user-owned table has `user_id` and an RLS policy so users only see their own rows. Schema changes go in versioned migrations under `supabase/migrations/`.
- Never store a full BVN: keep a hash (with a secret pepper) and the last 4 digits only. Admin screens never show BVNs in full.
- Consent rows are never edited, only marked withdrawn. Every report pull and every referral links to its consent.
- Raw credit reports are encrypted at rest, separately from other data.
- Every admin view or change of personal data writes to `audit_log`. Admin needs two-step sign-in and named roles (reviewer, support, administrator).
- Retention periods are settings, not hard-coded.

**Secrets and logging.**
- **Never commit secrets.** All keys live in environment variables. Commit only `.env.example` with placeholder values; `.env*` (except the example) is git-ignored. Check `git diff --staged` for keys before every commit.
- Never write personal data (names, phones, BVNs, report contents) to logs, error reports or analytics.

**Tips and offers engines.**
- Tips: plain-code rules produce findings; pre-written templates turn findings into tips. A tip is never shown if any blank can't be filled. Template wording never promises a score, approval or loan. Users can tap "This isn't right".
- Offers: eligibility rules are JSON data per product, editable in admin. Fit labels: Likely approval / Good chance / Not yet (with the reason and distance, e.g. "You have 8 of 12 months"). Totals are calculated from product numbers and checked.
- Referrals: nothing goes to a partner until the user gives a specific consent naming that partner and what is shared.

**Local formats.** Naira as `₦1,200,000`; dates as `12 December 2026`; time zone `Africa/Lagos` (WAT); phones as `+234`. Use shared formatting helpers — never format by hand in components.

**Performance.** Home loads in under 3s on Chrome's slow 3G. Keep pages small: no large images, minimal JS, limited fonts. Show the last saved report and tips when offline, with a "last updated" note. Retry failed requests without losing what the user typed.

**Tests.** Automated tests are required for: tip rules and templates (every finding type, including the no-file user), eligibility rules and fit labels, total-cost calculations, consent checks, and formatting helpers. Run lint, type-check and tests before every commit.

**Git.** Small, focused commits with clear messages. Don't open pull requests unless asked.

## Open decisions (don't guess — use placeholders and flag)

Legal entity on consent screens (Tamora Industries Nigeria Ltd vs a new company); final consent wording (lawyer); data-location safeguards; retention periods; SMS, identity and bureau providers; partner terms. Put placeholder consent wording behind a version number so the approved text can be swapped in.
