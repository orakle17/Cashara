"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { FormAlert } from "@/components/forms/FormAlert";
import { NairaInput } from "@/components/forms/NairaInput";
import { SubmitButton } from "@/components/forms/SubmitButton";
import type { SearchState } from "@/app/offers/actions";
import { sortOffers, type SortBy } from "@/domain/offers/match";
import { CATEGORY_SEARCH, termLabel, type OfferCategory } from "@/domain/offers/search";
import { formatNaira } from "@/lib/format";
import { OfferCard } from "./OfferCard";

type Action = (prev: SearchState, form: FormData) => Promise<SearchState>;

function Err({ id, text }: { id: string; text?: string }) {
  return text ? (
    <span id={id} role="alert" className="text-sm font-semibold text-[#a13b00]">
      {text}
    </span>
  ) : null;
}

/**
 * "Let's find the best … for you", then the results, on one screen: answers stay filled in
 * when someone goes back to change them, and nothing is lost on a slow connection.
 */
export function SearchFlow({
  category,
  action,
  initial,
  base,
  brokerLine,
  goalButton,
}: {
  category: OfferCategory;
  action: Action;
  initial: Record<string, string>;
  /** Where offer details and apply pages live: "/offers" or "/examples/amaka/offers". */
  base: string;
  brokerLine: string;
  /** Renders "Make this my goal" for a Not yet offer (left out on the examples). */
  goalButton?: boolean;
}) {
  const config = CATEGORY_SEARCH[category];
  const [state, formAction] = useActionState<SearchState, FormData>(action, { values: initial });
  // Results show until someone taps "Change answers"; a new search shows its own results.
  const [dismissed, setDismissed] = useState<SearchState["results"] | null>(null);
  const [sortBy, setSortBy] = useState<SortBy>("fit");
  const [hideNotYet, setHideNotYet] = useState(false);
  const values = state.values;
  const errors = state.errors ?? {};
  const [amountChoice, setAmountChoice] = useState(values.amount ?? "");
  const results = state.results;
  const showResults = results && results !== dismissed;

  if (showResults) {
    const offers = sortOffers(results.offers, sortBy, results.search).filter(
      (o) => !hideNotYet || o.fit.label !== "not_yet",
    );
    const count = results.offers.length;
    const qs = (id: string) =>
      `?amount=${results.search.amount}${results.search.termMonths ? `&term=${results.search.termMonths}` : ""}&from=${encodeURIComponent(id)}`;
    return (
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[30px] leading-[1.1] font-extrabold tracking-[-1px]">
            {count === 0
              ? `No ${config.noun}s match yet`
              : `We found ${count} ${count === 1 ? config.noun : `${config.noun}s`} that may suit you`}
          </h1>
          <p className="text-sm text-muted">
            {formatNaira(results.search.amount)}
            {results.search.termMonths
              ? ` over ${termLabel(results.search.termMonths)}`
              : config.plans
                ? " budget"
                : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDismissed(results)}
            className="flex min-h-11 items-center gap-1.5 rounded-full border-2 border-divider bg-card px-3 text-sm font-extrabold"
          >
            <span aria-hidden="true">✎</span> {formatNaira(results.search.amount)}
            <span className="sr-only">: change your answers</span>
          </button>
          <label className="flex min-h-11 items-center gap-1.5 rounded-full border-2 border-divider bg-card px-3 text-sm font-extrabold">
            <span className="sr-only">Sort by</span>
            <span aria-hidden="true">⇅</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
              className="bg-transparent font-extrabold outline-none"
            >
              <option value="fit">Best fit</option>
              <option value="total">Lowest total</option>
              <option value="monthly">Lowest monthly</option>
            </select>
          </label>
          <label className="flex min-h-11 items-center gap-2 rounded-full border-2 border-divider bg-card px-3 text-sm font-extrabold">
            <input
              type="checkbox"
              checked={hideNotYet}
              onChange={(e) => setHideNotYet(e.target.checked)}
              className="size-4 accent-ink"
            />
            Hide Not yet
          </label>
        </div>
        <p className="text-center text-[13px] leading-relaxed text-muted">{brokerLine}</p>
        {results.fixFirst && (
          <Link
            href={results.fixFirst.href}
            prefetch={false}
            className="flex flex-col gap-0.5 rounded-[22px] bg-lilac px-4 py-3"
          >
            <span className="text-[15px] font-extrabold">Worth doing first</span>
            <span className="text-[13px] leading-snug text-[#3a2a8c]">
              {results.fixFirst.text} <span className="font-extrabold underline">See how</span>
            </span>
          </Link>
        )}
        {offers.map((o) => (
          <OfferCard
            key={o.product.id}
            offer={o}
            detailsHref={`${base}/product/${o.product.id}${qs(o.product.id)}`}
            applyHref={`${base}/product/${o.product.id}/leave${qs(o.product.id)}`}
            goalAction={
              goalButton ? (
                <Link
                  href={`${base}/goal/${category}`}
                  prefetch={false}
                  className="flex min-h-12 items-center justify-center rounded-full bg-lilac text-center text-[14px] leading-tight font-extrabold text-violet-text"
                >
                  Make this my goal
                </Link>
              ) : undefined
            }
          />
        ))}
        {count === 0 && (
          <p className="rounded-3xl bg-card p-5 text-sm leading-relaxed text-muted">
            No partner offers this amount yet. Try a different amount, or come back later as more
            partners join Cashara.
          </p>
        )}
        {results.outsideAmount > 0 && (
          <p className="text-[13px] text-muted">
            {results.outsideAmount} more{" "}
            {results.outsideAmount === 1 ? "offer doesn't" : "offers don't"} lend{" "}
            {formatNaira(results.search.amount)}. Change the amount to see{" "}
            {results.outsideAmount === 1 ? "it" : "them"}.
          </p>
        )}
        <p className="text-center text-[13px] leading-relaxed text-muted">{brokerLine}</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-[30px] leading-[1.1] font-extrabold tracking-[-1px]">
          Let&apos;s find the best {config.noun} for you
        </h1>
        <p className="text-base leading-relaxed text-muted">
          Answer a few questions to see offers that may suit you. Your answers aren&apos;t shared
          with lenders.
        </p>
      </div>
      <FormAlert message={state.error} />

      <fieldset
        className="flex flex-col gap-2.5"
        aria-describedby={errors.purpose ? "purpose-error" : undefined}
      >
        <legend className="mb-2.5 text-[17px] font-extrabold">{config.purposeQuestion}</legend>
        {config.purposes.map((p) => (
          <label
            key={p.value}
            className="flex min-h-14 cursor-pointer items-center gap-3 rounded-[18px] border-2 border-divider bg-card px-4 has-[:checked]:border-ink has-[:checked]:bg-mint-light has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-violet"
          >
            <input
              type="radio"
              name="purpose"
              value={p.value}
              defaultChecked={values.purpose === p.value}
              className="size-5 accent-ink"
            />
            <span className="text-[16px] font-semibold">{p.label}</span>
          </label>
        ))}
        <Err id="purpose-error" text={errors.purpose} />
      </fieldset>

      <fieldset
        className="flex flex-col gap-2.5"
        aria-describedby={errors.amount ? "amount-error" : undefined}
      >
        <legend className="mb-2.5 text-[17px] font-extrabold">{config.amountQuestion}</legend>
        <div className="grid grid-cols-2 gap-2">
          {config.amounts.map((a) => (
            <label
              key={a}
              className="flex min-h-14 cursor-pointer items-center justify-center rounded-[18px] border-2 border-divider bg-card px-2 text-[16px] font-extrabold has-[:checked]:border-ink has-[:checked]:bg-mint-light has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-violet"
            >
              <input
                type="radio"
                name="amount"
                value={String(a)}
                checked={amountChoice === String(a)}
                onChange={() => setAmountChoice(String(a))}
                className="sr-only"
              />
              {formatNaira(a)}
            </label>
          ))}
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-[15px] font-extrabold text-brand-text">
          <input
            type="radio"
            name="amount"
            value="other"
            checked={amountChoice === "other"}
            onChange={() => setAmountChoice("other")}
            className="size-4 accent-ink"
          />
          Enter a different amount
        </label>
        {amountChoice === "other" && (
          <span className="flex h-14 items-center rounded-[18px] border-2 border-divider bg-card px-4">
            <span aria-hidden="true" className="mr-2 font-extrabold text-muted-strong">
              ₦
            </span>
            <NairaInput
              name="otherAmount"
              defaultValue={values.otherAmount}
              aria-label="Amount in naira"
              className="h-full w-full bg-transparent text-lg font-extrabold outline-none"
            />
          </span>
        )}
        <Err id="amount-error" text={errors.amount} />
      </fieldset>

      {!config.plans && (
        <div className="flex flex-col gap-2.5">
          <label htmlFor="term" className="text-[17px] font-extrabold">
            How long do you want to repay it?
          </label>
          <select
            id="term"
            name="term"
            defaultValue={values.term || String(config.terms[1] ?? config.terms[0])}
            aria-describedby={`term-tip${errors.term ? " term-error" : ""}`}
            className="h-14 rounded-[18px] border-2 border-divider bg-card px-4 text-[16px] font-semibold"
          >
            {config.terms.map((t) => (
              <option key={t} value={t}>
                {termLabel(t)}
              </option>
            ))}
          </select>
          <p
            id="term-tip"
            className="flex gap-2.5 rounded-[18px] bg-violet-light p-3 text-sm leading-snug"
          >
            <span>
              <strong>Tip:</strong> repaying over a longer time means lower monthly payments, but
              you usually pay more in total.
            </span>
          </p>
          <Err id="term-error" text={errors.term} />
        </div>
      )}

      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-1 text-[17px] font-extrabold">
          Can you afford it? <span className="font-semibold text-muted">(optional)</span>
        </legend>
        <p className="text-sm leading-relaxed text-muted">
          Fill in both to see what each offer would leave you each month. We don&apos;t keep or
          share these.{" "}
          <a
            href="/guides/budget-calculator"
            target="_blank"
            rel="noopener"
            className="font-extrabold text-brand-text underline underline-offset-2"
          >
            Not sure? Use the budget calculator
            <span className="sr-only"> (opens in a new tab, so you keep what you typed here)</span>
          </a>
        </p>
        {(
          [
            ["takeHome", "Your take-home pay"],
            [
              "spending",
              "Essential spending: bills, food, transport and other credit payments. Not rent.",
            ],
          ] as const
        ).map(([name, label]) => (
          <label key={name} className="flex flex-col gap-1.5">
            <span className="text-sm font-extrabold">{label}</span>
            <span className="flex h-14 items-center rounded-[18px] border-2 border-divider bg-card px-4">
              <span aria-hidden="true" className="mr-2 font-extrabold text-muted-strong">
                ₦
              </span>
              <NairaInput
                name={name}
                defaultValue={values[name]}
                aria-describedby={errors[name] ? `${name}-error` : undefined}
                className="h-full w-full bg-transparent text-lg font-extrabold outline-none"
              />
              <span className="ml-2 shrink-0 text-sm font-semibold text-muted">per month</span>
            </span>
            <Err id={`${name}-error`} text={errors[name]} />
          </label>
        ))}
      </fieldset>

      <SubmitButton pendingText="Finding offers…">
        See {config.plans ? "plans" : `${config.noun}s`}
      </SubmitButton>
    </form>
  );
}
