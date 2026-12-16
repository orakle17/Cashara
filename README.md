# Cashara

A credit-health app for Nigerians: your credit report in plain words, tips to improve it, and offers from licensed partners when you're ready. Cashara never lends money and never sells user data.

- **Build spec:** [`docs/SPEC.md`](docs/SPEC.md), the source of truth.
- **Rules for every session:** [`CLAUDE.md`](CLAUDE.md)
- **Illustrations:** [`docs/design/illustrations.md`](docs/design/illustrations.md)

## Run it

Needs Node 22 and pnpm 10.

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000. Without keys, sign-in is switched off and you can look at the examples (`/examples`). Everything runs on mocks. To change settings, copy `.env.example` to `.env.local`. Never commit `.env.local`.

## Test address

The project is on Vercel. Each milestone is built on a branch first:

1. Every push to a branch gets its own **preview link**. Find it in the Vercel project under **Deployments** (pick the newest one for the branch and open **Visit**), or on the branch's latest commit on GitHub.
2. Open the preview on a phone and check the milestone's "Done when" column in `docs/SPEC.md`.
3. When it's right, merge the branch into `main`. The production address then updates by itself.

No settings or keys are needed on Vercel while everything runs on mocks.

## Sign-in set-up (once per Supabase project)

1. **Vercel → Settings → Environment Variables:** add every variable in `.env.example`. The public URL and publishable key come from Supabase → Project Settings → API Keys; the secret key from the same page; generate the two 64-character secrets with `openssl rand -hex 32`.
2. **Supabase → Authentication → Sign In / Providers → Phone:** switch phone sign-in on.
3. **Supabase → Authentication → Hooks → Send SMS:** choose HTTPS, set the URL to `https://<your production address>/api/hooks/send-sms`, generate a secret and put it in Vercel as `SEND_SMS_HOOK_SECRET`.
4. Redeploy in Vercel so the new settings take effect.

While the SMS provider is the mock, no real text is sent: the code screen shows it in an "Example inbox", marked as a test build.

## Team admin set-up (once per team member)

The team screens are at `/admin`. They need a work email, a password and an authenticator app. Nobody can make themselves a team member from the app.

1. In Supabase: **Authentication → Users → Add user → Create new user**. Type the work email and a strong password, and tick **Auto Confirm User**.
2. In Supabase: **SQL Editor → New query**, then run (with your own name, email and role: `administrator`, `support` or `reviewer`):

   ```sql
   insert into public.staff_members (user_id, display_name, role)
   select id, 'Your name', 'administrator' from auth.users where email = 'you@example.com';
   ```

3. Open `/admin` on the test address, sign in, and follow the steps to link an authenticator app.

To remove someone, set `active = false` on their `staff_members` row.

## Checks

| Command          | What it does                                                                             |
| ---------------- | ---------------------------------------------------------------------------------------- |
| `pnpm lint`      | Code style and mistakes                                                                  |
| `pnpm typecheck` | TypeScript                                                                               |
| `pnpm test`      | Unit tests (formats, consent, adapters and mock data, total cost, scrubbing)             |
| `pnpm test:db`   | Applies the database migration to a throwaway local Postgres and checks the access rules |
| `pnpm build`     | Production build                                                                         |

GitHub Actions runs all of them on every push.

## How it fits together

```
src/
  app/                  Screens (Next.js App Router)
  components/           Shared UI: tab bar, score ring, band scale, illustration
  domain/               Credit report types and plain calculations
  lib/                  Formatting (₦, dates in WAT, +234 phones) and privacy scrubbing
  server/
    adapters/           One folder per outside service: typed interface + mock
    config.ts           Which provider each service uses, and feature switches
    consent.ts          Consent checks used before every pull or referral
    sample-users.ts     EXAMPLE people for clicking through on the mocks
supabase/
  migrations/           Database schema, row-level security and rules
  tests/                Checks run by pnpm test:db
```

Screens never call a provider directly: they ask `getAdapters()` in `src/server/adapters`. Each service is set to `mock` until its contract is signed.
