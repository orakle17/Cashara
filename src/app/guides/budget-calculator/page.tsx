import type { Metadata } from "next";
import { BudgetCalculator } from "@/components/guides/BudgetCalculator";
import { CalcPage, safeBack } from "@/components/guides/CalcPage";

export const metadata: Metadata = { title: "Budget calculator" };

type Props = { searchParams: Promise<{ from?: string }> };

export default async function BudgetCalculatorPage({ searchParams }: Props) {
  const { from } = await searchParams;
  return (
    <CalcPage
      title="Budget calculator"
      intro="Add what comes in and what goes out each month to see what's left."
      back={safeBack(from)}
    >
      <BudgetCalculator />
    </CalcPage>
  );
}
