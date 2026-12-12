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

Open http://localhost:3000 and pick a sample person. Everything runs on mocks; no keys are needed. To change settings, copy `.env.example` to `.env.local`. Never commit `.env.local`.

## Checks

| Command | What it does |
| --- | --- |
| `pnpm lint` | Code style and mistakes |
| `pnpm typecheck` | TypeScript |
| `pnpm test` | Unit tests (formats, consent, adapters and mock data, total cost, scrubbing) |
| `pnpm test:db` | Applies the database migration to a throwaway local Postgres and checks the access rules |
| `pnpm build` | Production build |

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
