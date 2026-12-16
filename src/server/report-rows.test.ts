import { describe, expect, it } from "vitest";
import { reportSummary, scoreChange } from "@/domain/credit";
import { reportFromRows } from "./report-rows";

const base = { created_at: "", updated_at: "", user_id: "u1", report_id: "r1" };

describe("reportFromRows", () => {
  it("rebuilds the report the screens use, with numbers from Postgres numerics", () => {
    const stored = reportFromRows(
      { pulled_at: "2026-12-16T10:00:00Z", score: 612, consent_id: "c1" },
      [
        {
          ...base,
          id: "a1",
          account_type: "phone_financing",
          lender_name: "Lender A (example)",
          status: "open",
          balance: "42000.00" as unknown as number,
          original_amount: "120000.00" as unknown as number,
          opened_on: "2026-04-01",
          closed_on: null,
          payments_on_time: 7,
          payments_late: 1,
          last_late_date: "2026-08-25",
          monthly_history: ["on_time", "late"],
          name_matches: true,
          address_matches: false,
          phone_matches: true,
        },
      ],
      [
        {
          ...base,
          id: "e1",
          lender_name: "Bank B (example)",
          enquiry_date: "2026-11-18",
          purpose: null,
        },
      ],
      [
        { score: 612, recorded_at: "2026-12-16T10:00:00Z" },
        { score: 594, recorded_at: "2026-11-01T08:00:00Z" },
      ],
    );
    if (stored.status !== "found") throw new Error("expected a report");
    const r = stored.report;
    expect(r.scoreBand).toBe("fair");
    expect(r.accounts[0]?.balance).toBe(42000);
    expect(r.enquiries[0]?.purpose).toBe("other");
    expect(scoreChange(r)).toBe(18);
    expect(reportSummary(r).recordsToCheck).toBe(1);
  });
  it("returns no file when there's no score", () => {
    expect(
      reportFromRows(
        { pulled_at: "2026-12-16T10:00:00Z", score: null, consent_id: "c1" },
        [],
        [],
        [],
      ),
    ).toEqual({
      status: "no_file",
      checkedAt: "2026-12-16T10:00:00Z",
    });
  });
});
