/**
 * Optional, after launch. The AI service only ever receives findings: never names,
 * phone numbers, BVNs or report contents that identify someone.
 */
export interface TipFinding {
  findingType: string;
  values: Record<string, string | number>;
}

export interface AiAdapter {
  readonly provider: string;
  rewordTip(request: { finding: TipFinding; templateText: string }): Promise<{ text: string }>;
}
