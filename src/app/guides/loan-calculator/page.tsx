import type { Metadata } from "next";
import { getMessages } from "@/server/i18n";
import { CalcPage, safeBack } from "@/components/guides/CalcPage";
import { LoanCalculator } from "@/components/guides/LoanCalculator";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).calc.loanMeta };
}

type Props = { searchParams: Promise<{ mode?: string; from?: string }> };

export default async function LoanCalculatorPage({ searchParams }: Props) {
  const [{ mode, from }, all] = await Promise.all([searchParams, getMessages()]);
  const m = all.calc;
  return (
    <CalcPage title={m.loanTitle} intro={m.loanIntro} back={safeBack(from)}>
      <LoanCalculator initialMode={mode === "plan" ? "plan" : "loan"} m={m} />
    </CalcPage>
  );
}
