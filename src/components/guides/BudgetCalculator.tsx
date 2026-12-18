"use client";

import Link from "next/link";
import { BUDGET_IN, BUDGET_OUT, budgetCalc } from "@/domain/calculators/calculators";
import { formatNaira } from "@/lib/format";
import { say } from "@/i18n";
import type { Messages } from "@/i18n/en";
import { CalcField, shownErrors } from "./CalcField";
import { useSavedFields } from "./useSavedFields";

const INITIAL = Object.fromEntries([...BUDGET_IN, ...BUDGET_OUT].map(([k]) => [k, ""]));

/** Monthly budget: money in, money out, and what's left. Never suggests borrowing. */
export function BudgetCalculator({ m }: { m: Messages["calc"] }) {
  const { fields, set, clear } = useSavedFields("cashara.calc.budget", INITIAL);
  const calc = budgetCalc(fields, m.errors);
  const lines: Record<string, string> = m.lines;
  const hints: Record<string, string> = m.hints;
  const errors = calc.ok ? {} : shownErrors(fields, calc.errors);

  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 text-xl font-extrabold tracking-[-0.3px]">{m.moneyIn}</legend>
        {BUDGET_IN.map(([key, label]) => (
          <CalcField
            key={key}
            name={key}
            label={lines[key] ?? label}
            kind="naira"
            hint={hints[key]}
            value={fields[key] ?? ""}
            onChange={set}
            error={errors[key]}
          />
        ))}
      </fieldset>
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 text-xl font-extrabold tracking-[-0.3px]">{m.moneyOut}</legend>
        <p className="-mt-2 text-[13px] text-muted">{m.leaveEmpty}</p>
        {BUDGET_OUT.map(([key, label]) => (
          <CalcField
            key={key}
            name={key}
            label={lines[key] ?? label}
            kind="naira"
            hint={hints[key]}
            value={fields[key] ?? ""}
            onChange={set}
            error={errors[key]}
          />
        ))}
      </fieldset>

      {calc.ok && (
        <p
          aria-hidden="true"
          className="sticky bottom-3 flex min-h-12 items-center justify-between gap-3 rounded-full border-2 border-brand bg-card px-5 text-ink shadow-[0_8px_24px_rgba(14,15,19,0.14)]"
        >
          <span className="text-sm font-semibold">{m.leftEachMonth}</span>
          <span className="text-[17px] font-extrabold">{formatNaira(calc.result.left)}</span>
        </p>
      )}

      <section
        aria-live="polite"
        aria-labelledby="budget-result"
        className="flex flex-col gap-3 rounded-[24px] bg-mint-light p-4"
      >
        <h2 id="budget-result" className="text-[15px] font-extrabold">
          {m.yourMonth}
        </h2>
        {calc.ok ? (
          <>
            <dl className="flex flex-col rounded-2xl bg-card px-3">
              {(
                [
                  [m.in, formatNaira(calc.result.income)],
                  [m.out, formatNaira(calc.result.spending)],
                  [m.leftEachMonth, formatNaira(calc.result.left)],
                ] as const
              ).map(([k, v], i) => (
                <div
                  key={k}
                  className={`flex items-baseline justify-between gap-3 py-2.5 ${i < 2 ? "border-b border-divider" : ""}`}
                >
                  <dt className={`text-sm ${i === 2 ? "font-extrabold" : "text-muted"}`}>{k}</dt>
                  <dd className={i === 2 ? "text-xl font-extrabold" : "text-[15px] font-extrabold"}>
                    {v}
                  </dd>
                </div>
              ))}
            </dl>
            {calc.result.left < 0 ? (
              <p className="flex items-start gap-2 text-sm leading-relaxed">
                <span
                  aria-hidden="true"
                  className="mt-1.5 size-2.5 shrink-0 rounded-full bg-status-action"
                />
                <span>
                  <strong>{say(m.overspend, { amount: formatNaira(-calc.result.left) })}</strong>{" "}
                  {m.biggestFirst}{" "}
                  <Link
                    href="/guides/make-a-budget"
                    className="font-extrabold text-brand-text underline underline-offset-2"
                  >
                    {m.makeItFit}
                  </Link>
                  .
                </span>
              </p>
            ) : (
              <p className="flex items-start gap-2 text-sm leading-relaxed">
                <span
                  aria-hidden="true"
                  className="mt-1.5 size-2.5 shrink-0 rounded-full bg-status-good"
                />
                <span>
                  {calc.result.left === 0
                    ? m.allSpent
                    : say(m.leftOver, { amount: formatNaira(calc.result.left) })}
                </span>
              </p>
            )}
            {calc.result.repaymentShare !== null && calc.result.repaymentShare > 0 && (
              <p className="text-sm leading-relaxed">
                {say(m.repaymentShare, { pct: calc.result.repaymentShare })}
              </p>
            )}
          </>
        ) : (
          <p className="text-sm leading-relaxed">{m.fillPay}</p>
        )}
      </section>

      <button
        type="button"
        onClick={clear}
        className="flex min-h-11 items-center self-start text-sm font-extrabold text-muted-strong"
      >
        {m.clear}
      </button>
    </div>
  );
}
