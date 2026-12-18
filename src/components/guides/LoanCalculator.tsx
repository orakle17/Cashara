"use client";

import Link from "next/link";
import { useState } from "react";
import { loanCalc, planCalc } from "@/domain/calculators/calculators";
import { termLabel } from "@/domain/offers/search";
import { formatNaira } from "@/lib/format";
import { say } from "@/i18n";
import type { Messages } from "@/i18n/en";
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
export function LoanCalculator({
  initialMode = "loan",
  m,
}: {
  initialMode?: Mode;
  m: Messages["calc"];
}) {
  const { fields, set, clear } = useSavedFields("cashara.calc.loan", INITIAL);
  const [mode, setMode] = useState<Mode>(initialMode);

  return (
    <div className="flex flex-col gap-4">
      <div
        role="group"
        aria-label={m.modeAria}
        className="grid grid-cols-2 gap-1 rounded-full bg-page p-1"
      >
        {(
          [
            ["loan", m.modeLoan],
            ["plan", m.modePlan],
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
        <LoanForm fields={fields} set={set} m={m} />
      ) : (
        <PlanForm fields={fields} set={set} m={m} />
      )}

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

type FormProps = {
  fields: Record<string, string>;
  set: (name: string, value: string) => void;
  m: Messages["calc"];
};

function LoanForm({ fields, set, m }: FormProps) {
  const calc = loanCalc(fields, m.errors);
  const errors = calc.ok ? {} : shownErrors(fields, calc.errors);
  const method = fields.method === "reducing" ? "reducing" : "flat";
  return (
    <>
      <CalcField
        name="amount"
        label={m.amount}
        kind="naira"
        value={fields.amount ?? ""}
        onChange={set}
        error={errors.amount}
      />
      <div className="flex flex-col gap-2">
        <CalcField
          name="rate"
          label={m.rate}
          kind="rate"
          value={fields.rate ?? ""}
          onChange={set}
          error={errors.rate}
        />
        <div role="group" aria-label={m.rateAria} className="flex gap-2">
          {(
            [
              ["month", m.perMonth],
              ["year", m.perYear],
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
        label={m.months}
        kind="months"
        value={fields.months ?? ""}
        onChange={set}
        error={errors.months}
      />
      <CalcField
        name="fees"
        label={m.fees}
        kind="naira"
        hint={m.feesHint}
        value={fields.fees ?? ""}
        onChange={set}
        error={errors.fees}
      />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[15px] font-extrabold">{m.howCharged}</legend>
        {(
          [
            ["flat", m.flat, m.flatHint],
            ["reducing", m.reducing, m.reducingHint],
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
        <p className="text-[13px] text-muted">{m.notSure}</p>
      </fieldset>

      <section
        aria-live="polite"
        aria-labelledby="loan-result"
        className="flex flex-col gap-3 rounded-[24px] bg-lemon p-4"
      >
        <h2 id="loan-result" className="text-[15px] font-extrabold">
          {m.wouldCost}
        </h2>
        {calc.ok ? (
          <>
            <div className="flex flex-col">
              <span className="text-sm text-[#4a4020]">{m.total}</span>
              <span className="text-[32px] leading-tight font-extrabold">
                {formatNaira(calc.result.total)}
              </span>
            </div>
            <dl className="grid grid-cols-2 gap-2 rounded-2xl bg-card p-3">
              {(
                [
                  [m.eachMonth, formatNaira(calc.result.monthly)],
                  [m.for, termLabel(calc.result.termMonths)],
                  [m.oneOffFees, formatNaira(calc.result.fees)],
                  [m.costsYou, formatNaira(calc.result.cost)],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="flex flex-col">
                  <dt className="text-xs text-muted">{k}</dt>
                  <dd className="text-[15px] font-extrabold">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="text-sm leading-relaxed">
              {method === "flat" ? m.withReducing : m.withFlat}{" "}
              <strong>{formatNaira(calc.result.otherMethodTotal)}</strong>.
            </p>
          </>
        ) : (
          <p className="text-sm leading-relaxed">{m.fillLoan}</p>
        )}
      </section>
      <Footnote m={m} />
    </>
  );
}

function PlanForm({ fields, set, m }: FormProps) {
  const calc = planCalc(fields, m.errors);
  const errors = calc.ok ? {} : shownErrors(fields, calc.errors);
  return (
    <>
      <CalcField
        name="price"
        label={m.price}
        kind="naira"
        hint={m.priceHint}
        value={fields.price ?? ""}
        onChange={set}
        error={errors.price}
      />
      <CalcField
        name="deposit"
        label={m.deposit}
        kind="naira"
        value={fields.deposit ?? ""}
        onChange={set}
        error={errors.deposit}
      />
      <CalcField
        name="monthly"
        label={m.monthly}
        kind="naira"
        value={fields.monthly ?? ""}
        onChange={set}
        error={errors.monthly}
      />
      <CalcField
        name="planMonths"
        label={m.months}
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
          {m.wouldCost}
        </h2>
        {calc.ok ? (
          <>
            <div className="flex flex-col">
              <span className="text-sm text-[#4a4020]">{m.total}</span>
              <span className="text-[32px] leading-tight font-extrabold">
                {formatNaira(calc.result.total)}
              </span>
            </div>
            <p className="rounded-xl bg-card px-3 py-2 text-sm font-semibold">
              {calc.result.extra > 0
                ? say(m.extra, { amount: formatNaira(calc.result.extra) })
                : m.noExtra}
            </p>
          </>
        ) : (
          <p className="text-sm leading-relaxed">{m.fillPlan}</p>
        )}
      </section>
      <Footnote m={m} />
    </>
  );
}

function Footnote({ m }: { m: Messages["calc"] }) {
  return (
    <p className="text-[13px] leading-relaxed text-muted">
      {m.footnote}{" "}
      <Link
        href="/guides/borrowing-safely"
        className="font-extrabold text-brand-text underline underline-offset-2"
      >
        {m.borrowingSafely}
      </Link>
      .
    </p>
  );
}
