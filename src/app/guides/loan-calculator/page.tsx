import type { Metadata } from "next";
import { CalcPage, safeBack } from "@/components/guides/CalcPage";
import { LoanCalculator } from "@/components/guides/LoanCalculator";

export const metadata: Metadata = { title: "Loan cost calculator" };

type Props = { searchParams: Promise<{ mode?: string; from?: string }> };

export default async function LoanCalculatorPage({ searchParams }: Props) {
  const { mode, from } = await searchParams;
  return (
    <CalcPage
      title="Loan cost calculator"
      intro="See the total you'll pay for a loan or a pay-small-small plan, not just the monthly payment."
      back={safeBack(from)}
    >
      <LoanCalculator initialMode={mode === "plan" ? "plan" : "loan"} />
    </CalcPage>
  );
}
