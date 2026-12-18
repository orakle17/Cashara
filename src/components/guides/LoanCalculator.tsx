"use client";

import Link from "next/link";
import { useState } from "react";
import { loanCalc, planCalc } from "@/domain/calculators/calculators";
import { termLabel } from "@/domain/offers/search";
import { formatNaira } from "@/lib/format";
import { CalcField, shownErrors } from "./CalcField";
import { useSavedFields } from "./useSavedFields";

const INITIAL = {
  amount: "",
  rate: "",
  ratePer: "month",
  months: "",
  fees: "",
  method: "flat",
  price: "",
  deposit: "",
  monthly: "",
  planMonths: "",
};

type Mode = "loan" | "plan";

/** Loan cost calculator: a loan (rate, flat or reducing) or a pay-small-small plan. */
export function LoanCalculator({ initialMode = "loan" }: { initialMode?: Mode }) {
  const { fields, set, clear } = useSavedFields("cashara.calc.loan", INITIAL);
  const [mode, setMode] = useState<Mode>(initialMode);

  return (
    <div className="flex flex-col gap-4">
      <div
        role="group"
        aria-label="What are you working out?"
        className="grid grid-cols-2 gap-1 rounded-full bg-page p-1"
      >
        {(
          [
            ["loan", "A loan"],
            ["plan", "Pay small small"],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => setMode(m)}
            className={`min-h-11 rounded-full text-[15px] font-extrabold ${mode === m ? "bg-brand text-ink" : "text-muted-strong"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === "loan" ? (
        <LoanForm fields={fields} set={set} />
      ) : (
        <PlanForm fields={fields} set={set} />
      )}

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

type FormProps = { fields: Record<string, string>; set: (name: string, value: string) => void };

function LoanForm({ fields, set }: FormProps) {
  const calc = loanCalc(fields);
  const errors = calc.ok ? {} : shownErrors(fields, calc.errors);
  const method = fields.method === "reducing" ? "reducing" : "flat";
  return (
    <>
      <CalcField
        name="amount"
        label="How much you'd borrow"
        kind="naira"
        value={fields.amount ?? ""}
        onChange={set}
        error={errors.amount}
      />
      <div className="flex flex-col gap-2">
        <CalcField
          name="rate"
          label="Interest rate (%)"
          kind="rate"
          value={fields.rate ?? ""}
          onChange={set}
          error={errors.rate}
        />
        <div role="group" aria-label="The rate is charged" className="flex gap-2">
          {(
            [
              ["month", "Per month"],
              ["year", "Per year"],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              type="button"
              aria-pressed={(fields.ratePer ?? "month") === v}
              onClick={() => set("ratePer", v)}
              className={`min-h-11 rounded-full px-4 text-sm font-extrabold ${(fields.ratePer ?? "month") === v ? "bg-ink text-white" : "bg-page text-muted-strong"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <CalcField
        name="months"
        label="For how many months"
        kind="months"
        value={fields.months ?? ""}
        onChange={set}
        error={errors.months}
      />
      <CalcField
        name="fees"
        label="One-off fees (optional)"
        kind="naira"
        hint="For example a processing or insurance fee."
        value={fields.fees ?? ""}
        onChange={set}
        error={errors.fees}
      />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[15px] font-extrabold">How is interest charged?</legend>
        {(
          [
            ["flat", "Flat", "On the full amount every month. Most loan apps and personal loans."],
            [
              "reducing",
              "Reducing",
              "Only on what you still owe. Usual for car loans and mortgages.",
            ],
          ] as const
        ).map(([v, label, sub]) => (
          <label
            key={v}
            className={`flex min-h-14 items-start gap-3 rounded-2xl p-3 ${method === v ? "bg-mint-light" : "bg-page"}`}
          >
            <input
              type="radio"
              name="method"
              value={v}
              checked={method === v}
              onChange={() => set("method", v)}
              className="mt-1 size-5 accent-ink"
            />
            <span className="flex flex-col">
              <span className="text-[15px] font-extrabold">{label}</span>
              <span className="text-[13px] leading-snug text-muted">{sub}</span>
            </span>
          </label>
        ))}
        <p className="text-[13px] text-muted">
          Not sure? Ask the lender. Flat costs more for the same rate.
        </p>
      </fieldset>

      <section
        aria-live="polite"
        aria-labelledby="loan-result"
        className="flex flex-col gap-3 rounded-[24px] bg-lemon p-4"
      >
        <h2 id="loan-result" className="text-[15px] font-extrabold">
          What it would cost
        </h2>
        {calc.ok ? (
          <>
            <div className="flex flex-col">
              <span className="text-sm text-[#4a4020]">Total you&apos;ll pay</span>
              <span className="text-[32px] leading-tight font-extrabold">
                {formatNaira(calc.result.total)}
              </span>
            </div>
            <dl className="grid grid-cols-2 gap-2 rounded-2xl bg-card p-3">
              {(
                [
                  ["Each month", formatNaira(calc.result.monthly)],
                  ["For", termLabel(calc.result.termMonths)],
                  ["One-off fees", formatNaira(calc.result.fees)],
                  ["Costs you", formatNaira(calc.result.cost)],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="flex flex-col">
                  <dt className="text-xs text-muted">{k}</dt>
                  <dd className="text-[15px] font-extrabold">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="text-sm leading-relaxed">
              {method === "flat" ? "With reducing interest" : "With flat interest"} at the same
              rate, the total would be <strong>{formatNaira(calc.result.otherMethodTotal)}</strong>.
            </p>
          </>
        ) : (
          <p className="text-sm leading-relaxed">
            Fill in the amount, the rate and the months to see the total.
          </p>
        )}
      </section>
      <Footnote />
    </>
  );
}

function PlanForm({ fields, set }: FormProps) {
  const calc = planCalc(fields);
  const errors = calc.ok ? {} : shownErrors(fields, calc.errors);
  return (
    <>
      <CalcField
        name="price"
        label="Cash price"
        kind="naira"
        hint="What it costs if you pay all at once."
        value={fields.price ?? ""}
        onChange={set}
        error={errors.price}
      />
      <CalcField
        name="deposit"
        label="Deposit (optional)"
        kind="naira"
        value={fields.deposit ?? ""}
        onChange={set}
        error={errors.deposit}
      />
      <CalcField
        name="monthly"
        label="Monthly payment"
        kind="naira"
        value={fields.monthly ?? ""}
        onChange={set}
        error={errors.monthly}
      />
      <CalcField
        name="planMonths"
        label="For how many months"
        kind="months"
        value={fields.planMonths ?? ""}
        onChange={set}
        error={errors.planMonths}
      />

      <section
        aria-live="polite"
        aria-labelledby="plan-result"
        className="flex flex-col gap-3 rounded-[24px] bg-lemon p-4"
      >
        <h2 id="plan-result" className="text-[15px] font-extrabold">
          What it would cost
        </h2>
        {calc.ok ? (
          <>
            <div className="flex flex-col">
              <span className="text-sm text-[#4a4020]">Total you&apos;ll pay</span>
              <span className="text-[32px] leading-tight font-extrabold">
                {formatNaira(calc.result.total)}
              </span>
            </div>
            <p className="rounded-xl bg-card px-3 py-2 text-sm font-semibold">
              {calc.result.extra > 0
                ? `That's ${formatNaira(calc.result.extra)} more than the cash price.`
                : "That's no more than the cash price."}
            </p>
          </>
        ) : (
          <p className="text-sm leading-relaxed">
            Fill in the cash price, the monthly payment and the months to see the total.
          </p>
        )}
      </section>
      <Footnote />
    </>
  );
}

function Footnote() {
  return (
    <p className="text-[13px] leading-relaxed text-muted">
      These are general sums. A lender&apos;s own figures can differ a little, so ask them for the
      total before you agree. Read more in{" "}
      <Link
        href="/guides/borrowing-safely"
        className="font-extrabold text-brand-text underline underline-offset-2"
      >
        Borrowing safely
      </Link>
      .
    </p>
  );
}
