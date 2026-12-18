import type { Metadata } from "next";
import { getMessages } from "@/server/i18n";
import { BudgetCalculator } from "@/components/guides/BudgetCalculator";
import { CalcPage, safeBack } from "@/components/guides/CalcPage";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).calc.budgetMeta };
}

type Props = { searchParams: Promise<{ from?: string }> };

export default async function BudgetCalculatorPage({ searchParams }: Props) {
  const [{ from }, all] = await Promise.all([searchParams, getMessages()]);
  const m = all.calc;
  return (
    <CalcPage title={m.budgetTitle} intro={m.budgetIntro} back={safeBack(from)}>
      <BudgetCalculator m={m} />
    </CalcPage>
  );
}
