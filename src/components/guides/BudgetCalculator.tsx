"use client";

import Link from "next/link";
import { BUDGET_IN, BUDGET_OUT, budgetCalc } from "@/domain/calculators/calculators";
import { formatNaira } from "@/lib/format";
import { CalcField, shownErrors } from "./CalcField";
import { useSavedFields } from "./useSavedFields";

const INITIAL = Object.fromEntries([...BUDGET_IN, ...BUDGET_OUT].map(([k]) => [k, ""]));

const HINTS: Record<string, string> = {
  pay: "What lands in your account after tax and pension.",
  rent: "Rent for a year? Divide it by 12. Add electricity, water and waste.",
  school: "Divide a term's fees by the months it covers.",
};

/** Monthly budget: money in, money out, and what's left. Never suggests borrowing. */
export function BudgetCalculator() {
  const { fields, set, clear } = useSavedFields("cashara.calc.budget", INITIAL);
  const calc = budgetCalc(fields);
  const errors = calc.ok ? {} : shownErrors(fields, calc.errors);

  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 text-xl font-extrabold tracking-[-0.3px]">
          Money in each month
        </legend>
        {BUDGET_IN.map(([key, label]) => (
          <CalcField
            key={key}
            name={key}
            label={label}
            kind="naira"
            hint={HINTS[key]}
            value={fields[key] ?? ""}
            onChange={set}
            error={errors[key]}
          />
        ))}
      </fieldset>
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 text-xl font-extrabold tracking-[-0.3px]">
          Money out each month
        </legend>
        <p className="-mt-2 text-[13px] text-muted">Leave a box empty if it doesn&apos;t apply.</p>
        {BUDGET_OUT.map(([key, label]) => (
          <CalcField
            key={key}
            name={key}
            label={label}
            kind="naira"
            hint={HINTS[key]}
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
          <span className="text-sm font-semibold">Left each month</span>
          <span className="text-[17px] font-extrabold">{formatNaira(calc.result.left)}</span>
        </p>
      )}

      <section
        aria-live="polite"
        aria-labelledby="budget-result"
        className="flex flex-col gap-3 rounded-[24px] bg-mint-light p-4"
      >
        <h2 id="budget-result" className="text-[15px] font-extrabold">
          Your month
        </h2>
        {calc.ok ? (
          <>
            <dl className="flex flex-col rounded-2xl bg-card px-3">
              {(
                [
                  ["Money in", formatNaira(calc.result.income)],
                  ["Money out", formatNaira(calc.result.spending)],
                  ["Left each month", formatNaira(calc.result.left)],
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
                  <strong>
                    You&apos;re spending {formatNaira(-calc.result.left)} more than comes in.
                  </strong>{" "}
                  Start with the biggest costs.{" "}
                  <Link
                    href="/guides/make-a-budget"
                    className="font-extrabold text-brand-text underline underline-offset-2"
                  >
                    See ways to make it fit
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
                    ? "Everything that comes in is spent. A small amount set aside each month helps with surprises."
                    : `You have ${formatNaira(calc.result.left)} left each month. Moving some to savings on payday helps with surprises.`}
                </span>
              </p>
            )}
            {calc.result.repaymentShare !== null && calc.result.repaymentShare > 0 && (
              <p className="text-sm leading-relaxed">
                Loan repayments take <strong>{calc.result.repaymentShare}%</strong> of what comes
                in. The smaller this is, the easier it is to cope if something goes wrong.
              </p>
            )}
          </>
        ) : (
          <p className="text-sm leading-relaxed">Fill in your take-home pay to see your month.</p>
        )}
      </section>

      <button
        type="button"
        onClick={clear}
        className="flex min-h-11 items-center self-start text-sm font-extrabold text-muted-strong"
      >
        Clear all boxes
      </button>
    </div>
  );
}
