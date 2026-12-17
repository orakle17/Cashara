"use client";

import { useActionState, useState } from "react";
import { FormAlert } from "@/components/forms/FormAlert";
import {
  ACCOUNT_STATUSES,
  ACCOUNT_TYPES,
  emptyAccount,
  emptySearch,
  SEARCH_PURPOSES,
  type AccountEntry,
  type PilotEntry,
  type SearchEntry,
} from "@/domain/pilot/entry";
import { stripMonths } from "@/domain/report-view";
import { formatMonthYear } from "@/lib/format";
import type { PilotActionState } from "../actions";

type Action = (prev: PilotActionState, form: FormData) => Promise<PilotActionState>;

const input =
  "min-h-11 w-full rounded-xl bg-page px-3 text-sm font-semibold disabled:bg-card disabled:text-ink";

function Err({ id, errors }: { id: string; errors: Record<string, string> }) {
  const message = errors[id];
  return message ? (
    <span id={`${id}-error`} role="alert" className="text-xs font-semibold text-[#a13b00]">
      {message}
    </span>
  ) : null;
}

function Text({
  id,
  label,
  value,
  onChange,
  errors,
  readOnly,
  type = "text",
  inputMode,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  errors: Record<string, string>;
  readOnly: boolean;
  type?: string;
  inputMode?: "numeric" | "text";
}) {
  return (
    <label className="flex flex-col gap-1" htmlFor={id}>
      <span className="text-xs font-extrabold">{label}</span>
      <input
        id={id}
        type={type}
        inputMode={inputMode}
        value={value}
        disabled={readOnly}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={errors[id] ? true : undefined}
        aria-describedby={errors[id] ? `${id}-error` : undefined}
        className={input}
      />
      <Err id={id} errors={errors} />
    </label>
  );
}

function Select({
  id,
  label,
  value,
  options,
  onChange,
  errors,
  readOnly,
}: {
  id: string;
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (v: string) => void;
  errors: Record<string, string>;
  readOnly: boolean;
}) {
  return (
    <label className="flex flex-col gap-1" htmlFor={id}>
      <span className="text-xs font-extrabold">{label}</span>
      <select
        id={id}
        value={value}
        disabled={readOnly}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={errors[id] ? `${id}-error` : undefined}
        className={input}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <Err id={id} errors={errors} />
    </label>
  );
}

const MONTH_OPTIONS = [
  { value: "on_time", label: "On time" },
  { value: "late", label: "Late" },
  { value: "none", label: "None" },
];

/** The team types a CRC self-enquiry report in here. Drafts save; a second person publishes. */
export function EntryForm({
  initial,
  readOnly,
  action,
}: {
  initial: PilotEntry;
  readOnly: boolean;
  action: Action;
}) {
  const [entry, setEntry] = useState<PilotEntry>(initial);
  const [state, formAction] = useActionState<PilotActionState, FormData>(action, {});
  const errors = state.errors ?? {};
  const months = /^\d{4}-\d{2}-\d{2}$/.test(entry.reportDate)
    ? stripMonths(`${entry.reportDate}T11:00:00Z`).map((d) => formatMonthYear(d))
    : Array.from({ length: 12 }, (_, i) => `Month ${i + 1}`);

  const set = (patch: Partial<PilotEntry>) => setEntry((e) => ({ ...e, ...patch }));
  const setAccount = (i: number, patch: Partial<AccountEntry>) =>
    setEntry((e) => ({
      ...e,
      accounts: e.accounts.map((a, j) => (j === i ? { ...a, ...patch } : a)),
    }));
  const setSearch = (i: number, patch: Partial<SearchEntry>) =>
    setEntry((e) => ({
      ...e,
      searches: e.searches.map((sr, j) => (j === i ? { ...sr, ...patch } : sr)),
    }));
  const common = { errors, readOnly };

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="entry" value={JSON.stringify(entry)} />
      <h2 className="text-xl font-extrabold">
        {readOnly ? "What was typed in" : "Type in the report"}
      </h2>
      <FormAlert message={state.error} />
      {state.done && (
        <p role="status" className="rounded-[18px] bg-mint-light px-4 py-3 text-sm font-semibold">
          {state.done}
        </p>
      )}

      <section className="grid grid-cols-2 gap-3 rounded-3xl bg-card p-4">
        <Text
          id="reportDate"
          label="Date on the report"
          type="date"
          value={entry.reportDate}
          onChange={(v) => set({ reportDate: v })}
          {...common}
        />
        <Text
          id="score"
          label="Score (300–850)"
          inputMode="numeric"
          value={entry.score}
          onChange={(v) => set({ score: v })}
          {...common}
        />
        <label className="col-span-2 flex min-h-11 items-center gap-3 text-sm font-semibold">
          <input
            type="checkbox"
            checked={entry.noFile}
            disabled={readOnly}
            onChange={(e) => set({ noFile: e.target.checked })}
            className="size-5 accent-ink"
          />
          The report says CRC has no credit file for this person
        </label>
        <div className="col-span-2">
          <Err id="accounts" errors={errors} />
          <Err id="searches" errors={errors} />
        </div>
      </section>

      {!entry.noFile && (
        <>
          <h3 className="text-[17px] font-extrabold">Accounts ({entry.accounts.length})</h3>
          {entry.accounts.map((a, i) => {
            const id = (f: string) => `accounts.${i}.${f}`;
            return (
              <fieldset key={i} className="grid grid-cols-2 gap-3 rounded-3xl bg-card p-4">
                <legend className="sr-only">Account {i + 1}</legend>
                <p className="col-span-2 text-sm font-extrabold">Account {i + 1}</p>
                <Select
                  id={id("accountType")}
                  label="Type"
                  value={a.accountType}
                  options={ACCOUNT_TYPES}
                  onChange={(v) => setAccount(i, { accountType: v })}
                  {...common}
                />
                <Text
                  id={id("lenderName")}
                  label="Lender"
                  value={a.lenderName}
                  onChange={(v) => setAccount(i, { lenderName: v })}
                  {...common}
                />
                <Select
                  id={id("status")}
                  label="Status"
                  value={a.status}
                  options={ACCOUNT_STATUSES}
                  onChange={(v) => setAccount(i, { status: v })}
                  {...common}
                />
                <Text
                  id={id("balance")}
                  label="Balance (₦)"
                  inputMode="numeric"
                  value={a.balance}
                  onChange={(v) => setAccount(i, { balance: v })}
                  {...common}
                />
                <Text
                  id={id("originalAmount")}
                  label="Amount borrowed (₦)"
                  inputMode="numeric"
                  value={a.originalAmount}
                  onChange={(v) => setAccount(i, { originalAmount: v })}
                  {...common}
                />
                <Text
                  id={id("openedOn")}
                  label="Opened"
                  type="date"
                  value={a.openedOn}
                  onChange={(v) => setAccount(i, { openedOn: v })}
                  {...common}
                />
                <Text
                  id={id("closedOn")}
                  label="Closed (if closed)"
                  type="date"
                  value={a.closedOn}
                  onChange={(v) => setAccount(i, { closedOn: v })}
                  {...common}
                />
                <Text
                  id={id("paymentsOnTime")}
                  label="Payments on time"
                  inputMode="numeric"
                  value={a.paymentsOnTime}
                  onChange={(v) => setAccount(i, { paymentsOnTime: v })}
                  {...common}
                />
                <Text
                  id={id("paymentsLate")}
                  label="Payments late"
                  inputMode="numeric"
                  value={a.paymentsLate}
                  onChange={(v) => setAccount(i, { paymentsLate: v })}
                  {...common}
                />
                <Text
                  id={id("lastLateDate")}
                  label="Last late payment"
                  type="date"
                  value={a.lastLateDate}
                  onChange={(v) => setAccount(i, { lastLateDate: v })}
                  {...common}
                />
                <fieldset
                  className="col-span-2 flex flex-col gap-2"
                  aria-describedby={
                    errors[id("monthlyHistory")] ? `${id("monthlyHistory")}-error` : undefined
                  }
                >
                  <legend className="text-xs font-extrabold">Last 12 months, oldest first</legend>
                  <div className="grid grid-cols-3 gap-2">
                    {a.monthlyHistory.map((m, k) => (
                      <label key={k} className="flex flex-col gap-0.5">
                        <span className="text-[11px] text-muted">{months[k]}</span>
                        <select
                          value={m}
                          disabled={readOnly}
                          onChange={(e) =>
                            setAccount(i, {
                              monthlyHistory: a.monthlyHistory.map((x, n) =>
                                n === k ? e.target.value : x,
                              ),
                            })
                          }
                          className={input}
                        >
                          {MONTH_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </div>
                  <Err id={id("monthlyHistory")} errors={errors} />
                </fieldset>
                <fieldset className="col-span-2 flex flex-col">
                  <legend className="text-xs font-extrabold">
                    Do these details on the account match the person?
                  </legend>
                  {(
                    [
                      ["nameMatches", "Name"],
                      ["addressMatches", "Address"],
                      ["phoneMatches", "Phone number"],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex min-h-11 items-center gap-3 text-sm font-semibold"
                    >
                      <input
                        type="checkbox"
                        checked={a[key]}
                        disabled={readOnly}
                        onChange={(e) => setAccount(i, { [key]: e.target.checked })}
                        className="size-5 accent-ink"
                      />
                      {label} matches
                    </label>
                  ))}
                </fieldset>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => set({ accounts: entry.accounts.filter((_, j) => j !== i) })}
                    className="col-span-2 flex min-h-11 items-center self-start text-sm font-extrabold text-[#a13b00]"
                  >
                    Remove account {i + 1}
                  </button>
                )}
              </fieldset>
            );
          })}
          {!readOnly && (
            <button
              type="button"
              onClick={() => set({ accounts: [...entry.accounts, emptyAccount()] })}
              className="flex min-h-12 items-center justify-center rounded-full border-2 border-dashed border-ink text-sm font-extrabold"
            >
              Add an account
            </button>
          )}

          <h3 className="text-[17px] font-extrabold">Lender searches ({entry.searches.length})</h3>
          {entry.searches.map((sr, i) => {
            const id = (f: string) => `searches.${i}.${f}`;
            return (
              <fieldset key={i} className="grid grid-cols-2 gap-3 rounded-3xl bg-card p-4">
                <legend className="sr-only">Search {i + 1}</legend>
                <Text
                  id={id("lenderName")}
                  label="Lender"
                  value={sr.lenderName}
                  onChange={(v) => setSearch(i, { lenderName: v })}
                  {...common}
                />
                <Text
                  id={id("enquiryDate")}
                  label="Date"
                  type="date"
                  value={sr.enquiryDate}
                  onChange={(v) => setSearch(i, { enquiryDate: v })}
                  {...common}
                />
                <Select
                  id={id("purpose")}
                  label="Why"
                  value={sr.purpose}
                  options={SEARCH_PURPOSES}
                  onChange={(v) => setSearch(i, { purpose: v })}
                  {...common}
                />
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => set({ searches: entry.searches.filter((_, j) => j !== i) })}
                    className="flex min-h-11 items-center self-end text-sm font-extrabold text-[#a13b00]"
                  >
                    Remove search {i + 1}
                  </button>
                )}
              </fieldset>
            );
          })}
          {!readOnly && (
            <button
              type="button"
              onClick={() => set({ searches: [...entry.searches, emptySearch()] })}
              className="flex min-h-12 items-center justify-center rounded-full border-2 border-dashed border-ink text-sm font-extrabold"
            >
              Add a search
            </button>
          )}
        </>
      )}

      {!readOnly && (
        <div className="flex flex-col gap-2">
          <button
            type="submit"
            name="intent"
            value="draft"
            className="flex min-h-12 items-center justify-center rounded-full border-2 border-ink text-[15px] font-extrabold"
          >
            Save draft
          </button>
          <button
            type="submit"
            name="intent"
            value="submit"
            className="flex min-h-[58px] items-center justify-center rounded-full bg-brand text-[17px] font-extrabold text-ink"
          >
            Send for checking
          </button>
        </div>
      )}
    </form>
  );
}
