# Pidgin (Naijá): word list and notes for the reviewer

Cashara can be used in English or Naijá (Nigerian Pidgin). All the Pidgin is a **draft**. Before Pidgin is switched on for real people, a fluent reader checks it and an administrator ticks "Pidgin checked by a fluent reader" on Team admin → Launch, naming them.

## Where the words are

- **Screens, buttons, errors, notifications:** `src/i18n/pcm.ts`. The English is in `src/i18n/en.ts`, in the same order, so the two can be read side by side.
- **Tips:** `TIP_TEMPLATES_PCM` in `src/domain/tips/templates.ts`.
- **Money guides:** Team admin → Guides (each guide has an English and a Pidgin version).
- **Notifications the database writes** (dispute updates, reminders): the `notification_wording` table.

Words in `{curly brackets}` are blanks filled in by the app, like `{lender}` or `{amount}`. Keep them exactly as they are; a test checks that the English and Pidgin have the same ones.

## Rules

1. **Clear before clever.** Write how people talk, but so someone who mostly reads English still follows. Avoid slang that's local to one city.
2. **Amounts, dates and numbers stay as figures:** ₦50,000, 12 months, 12 December 2026. Never write numbers in words.
3. **Keep money words people already use:** loan, credit report, credit score, lender, account, deposit, interest, fee, total. Don't invent Pidgin for them.
4. **The same thing is always said the same way** (see the list below).
5. **Never promise** a score, an approval or a loan, and never push people to borrow. The lender always decides.
6. **Consents and the privacy notice stay in English** until the lawyer approves Pidgin wording. The app says so in Pidgin on those screens.

## Word list

| English                         | Pidgin                                          |
| ------------------------------- | ----------------------------------------------- |
| credit report                   | credit report                                   |
| credit score / score            | credit score / score                            |
| lender                          | lender                                          |
| on time                         | on time                                         |
| late payment                    | payment wey late / late payment                 |
| not paid as agreed              | you never pay as una agree                      |
| total you'll pay                | total wey you go pay                            |
| monthly payment                 | monthly payment                                 |
| take-home pay                   | take-home pay                                   |
| what's left                     | wetin remain                                    |
| essential spending              | things wey you must spend on                    |
| withdraw (a consent, a dispute) | cancel                                          |
| consent / what you agreed to    | permission / wetin you don agree to             |
| dispute                         | dispute                                         |
| it's free                       | e free                                          |
| the lender makes the decision   | na the lender go make the final decision        |
| Cashara may be paid             | Cashara fit collect money / partners fit pay us |
| Likely approval                 | Dem fit gree                                    |
| Good chance                     | Better chance dey                               |
| Not yet                         | Never reach yet                                 |
| please try again in a minute    | abeg try again after one minute                 |
| we couldn't…                    | we no fit…                                      |
| new here                        | new for here                                    |
| it's common                     | na normal thing                                 |
| looking good (status)           | e dey okay                                      |
| even with no loans yet          | even if you never collect any loan before       |
| your network/internet           | your network                                    |

## Not translated

- Team admin screens (the team works in English).
- The letter to CRC (a formal letter to a company).
- The sign-in code text message: it's sent before we know someone's language.
- Field names inside "Download my data" (it's a data file).
