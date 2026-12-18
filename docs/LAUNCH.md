# Launching Cashara

The lawyer's questions and every draft wording are in the **legal review pack**, a shareable
doc: https://claude.ai/artifact/RA644jujerLPSDAigziy3V (private until you share it).

The checklist itself lives in the app: **Team admin → Launch** (`/admin/launch`). It reads the
settings automatically and lets an administrator tick off what the lawyer, CRC and the founders
confirm. The live app stays closed to sign-ups until every line is green. This page explains how
to get each line green.

## 1. The live database (in the Cardozer organisation)

Testing and previews keep using the `cashara` project in the Agent Phil organisation. Real users
get their own project, so unfinished work and test data never touch their reports.

1. In Supabase, open the **Cardozer** organisation and choose the **Pro** plan (about $25 a
   month for the organisation: daily backups, no pausing). Prices change: check
   supabase.com/pricing.
2. Create a project named `cashara-live` in **London (eu-west-2)**. Use a long random database
   password and keep it in your password manager, not in chat or the repository.
3. Apply every file in `supabase/migrations/`, in order. (Connect Supabase to the Cardozer
   organisation so Claude can do this, or run each file in the SQL Editor.)
4. **Authentication settings** (same as the test project, plus):
   - Phone sign-in on, with the Send SMS hook pointing to the live address
     (`https://<live domain>/api/hooks/send-sms`) and a new hook secret.
   - Email sign-in on for team accounts only; turn off "Allow new users to sign up" for email
     if the dashboard offers it per provider.
   - Multi-factor: TOTP (authenticator app) on. Text-message MFA isn't needed.
   - **Attack protection: leaked-password protection on.**
   - Rate limits: keep the defaults or lower them. Texts per hour per number should stay low
     (Supabase's default is fine), since each text costs money once real SMS is on.
5. Check **Database → Backups** shows daily backups. Then test a restore once (see 5 below).
6. Create the team accounts on work emails and add them to `staff_members` (see README →
   Team admin set-up). At least two of them must be support or administrator.

## 2. Vercel: Production settings only

Set these in Vercel → Project → Settings → Environment Variables, ticking **Production** only.
Previews keep the test values.

| Setting                                                                           | Live value                                                                                              |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `CASHARA_ENVIRONMENT`                                                             | `live`                                                                                                  |
| `CASHARA_REPORT_ROUTES`                                                           | `bureau`                                                                                                |
| `CASHARA_IDENTITY_NUMBER`                                                         | `bvn` or `nin`, as the lawyer confirms                                                                  |
| `CASHARA_SMS_PROVIDER`, `CASHARA_IDENTITY_PROVIDER`, `CASHARA_BUREAU_PROVIDER`    | the real providers, once built and tested                                                               |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`                | from `cashara-live`                                                                                     |
| `SUPABASE_SECRET_KEY`                                                             | from `cashara-live`                                                                                     |
| `CASHARA_ID_HASH_PEPPER`, `CASHARA_REPORT_ENCRYPTION_KEY`, `SEND_SMS_HOOK_SECRET` | **new** values, made fresh with `openssl rand -hex 32` on your own computer. Never reuse the test ones. |
| `NEXT_PUBLIC_SENTRY_DSN`                                                          | the live Sentry project (optional)                                                                      |

Keep a copy of `CASHARA_ID_HASH_PEPPER` and `CASHARA_REPORT_ENCRYPTION_KEY` in your password
manager. Without them, identity checks can't spot repeat sign-ups and stored reports can't be
opened.

## 3. Changing keys

| Key                   | How to change it                                                                                     | What happens                                                 |
| --------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Supabase secret key   | Create a new one in Supabase, put it in Vercel, redeploy, then delete the old one                    | Nothing visible to people                                    |
| Send SMS hook secret  | Make a new one, put it in both Supabase and Vercel at the same time, redeploy                        | Sign-in texts pause for a minute while both update           |
| Report encryption key | Ask Claude to add key versions first (the stored format already has a version byte), then re-encrypt | Don't change it by hand: old reports would become unreadable |
| ID hash pepper        | Don't change it unless it leaked. If it did, ask Claude to plan a re-check of identity numbers       | Changing it stops repeat sign-ups being spotted              |

Change a key straight away if it may have been seen by anyone who shouldn't have it.

## 4. Data deletion on schedule

Retention periods are settings in the `app_settings` table (`retention.*`). Once the lawyer
gives them, an administrator sets them in the Supabase SQL Editor, for example:

```sql
update public.app_settings set value = '24' where key = 'retention.credit_reports_months';
```

A job runs every night at 02:00 Lagos time (`public.apply_retention()`) and deletes what's past
its period. It never deletes a person's newest report, or a consent that a report, dispute,
referral or shared report still points to. Each run is written to the audit log.

## 5. Testing a restore

Once a month at first, then each quarter: in the Supabase dashboard, restore the latest backup
into a **new, temporary** project, sign in to the app pointed at it in a preview, check a
report opens, then delete the temporary project. Note the date in Launch → Security.

## 6. Questions for CRC

Take these to the CRC meeting. Answers go in Launch → CRC.

1. **Access route.** API or web portal? Sandbox access and test identities for building and
   testing the connection.
2. **Identifiers.** Which details does CRC accept to find a report: BVN, NIN, or name, date of
   birth and phone? If it works without the BVN, Cashara won't ask for it.
3. **Monthly updates.** Cashara never stores a full BVN or NIN. Does CRC return its own
   reference for a person at the first pull, which we can use to request their updated report
   each month? If not, people would have to type their number again each month.
4. **Data format.** A sample response: accounts, payment history (how many months), searches,
   score and score bands. Is the 300–850 scale and its bands CRC's own?
5. **Limits and price.** Price per pull, monthly minimums, how often one person's report can be
   pulled, and whether a pull shows as a search on their report (Cashara tells people it
   doesn't).
6. **Consent.** What consent CRC needs to see from each person, and whether ours (wording in the
   lawyer pack) is enough.
7. **Disputes.** How CRC accepts disputes raised on a person's behalf: email, portal or API;
   whether a signed authorisation is needed; how long checks usually take (the app tells people
   "we'll tell you once CRC confirms it").
8. **Data location.** Whether CRC requires report data to be stored in Nigeria.

## 7. Questions for a lending partner

Before adding a real partner (for example FundColony) in Team admin → Offers:

1. **Agreement.** Signed partner agreement, fee per funded loan, and when fees are paid.
2. **Licence.** Exact registered name, licence or registration number, and regulator (CBN, FCCPC).
3. **Products.** For each: smallest and largest amount, shortest and longest term, interest (and how it's charged: flat on the full amount, or on what's still owed), every fee, and what people need (account, BVN or NIN, salary, guarantor).
4. **Who they lend to.** Their rules in plain terms: months of on-time history, late payments, unpaid accounts, lowest score, income or job, states they lend in.
5. **Apply link.** The page people apply on, and where Cashara's reference (CSH-…) goes in the link.
6. **Reporting back.** How they'll tell Cashara what happened to each reference (accepted, not accepted, paid out): an email each week to start, a file, or an API.
7. **Their own check.** Whether they offer a quick check of likely approval (pre-approval) that Cashara could show in place of its estimate.

8. **Reporting to CRC.** Do they report every account to CRC every month? (Products only show on Build as "ways to start your record" once this is confirmed: tick "Reports every payment to CRC" in admin.)
9. **Credit builder.** Could they offer a locked-savings credit builder: an amount held for the person, paid monthly, reported to CRC, given back at the end? At what fee, and do they pay interest on the locked money?

Questions for CRC about credit builders: how a small, fully repaid account affects a thin or empty file, and how soon it shows on the report.

Until there's a signed agreement, don't add a real partner's name, logo or products: use example partners. When a real partner's credit builder is switched on, use "Tell everyone on the list" in Team admin → Offers.

## 8. Partner features (Team admin → Switches)

Offers, the credit builder and lender checks are switched on and off by an administrator in Team admin → Switches, with a reason each time. The live database starts with every switch off. On the live app a feature can't be switched on while its service is still the mock: connect the real partner first. Remove any old `CASHARA_FEATURE_*` settings from Vercel: the app no longer reads them.

## 9. Pidgin

Pidgin is a draft until a fluent reader checks it (word list and where everything lives: `docs/design/pidgin.md`). Then:

1. Tick "Pidgin checked by a fluent reader" on Team admin → Launch, naming them in the note.
2. Switch Pidgin on in Team admin → Switches.

Also ask the lawyer whether consents and the privacy notice need approved Pidgin versions. Until then they show in English, with a Pidgin note saying why, and each consent records the exact English wording shown.

## 10. Premium (not built: decide later)

Premium was put on hold in December 2026. Before planning it again, find out:

- From CRC: the price of each report pull, and how often one person's report may be refreshed (weekly? on demand?). Premium's main extra is more frequent updates, so this sets whether it's possible and what it could cost.
- From the lawyer: subscription terms, cancelling and refunds, and any consumer-protection rules for paid tiers.
- From the founders: what stays free for everyone. Proposed: the report, tips, disputes, guides, consent rights and deleting your data always stay free; premium only adds convenience.

## 11. Before the doors open

- Outside security test (a firm or independent tester checks the live app), or a recorded
  decision not to.
- Every line in Launch is green.
- One last sign-up on the live app with a founder's own phone, then delete that account from
  Settings.
