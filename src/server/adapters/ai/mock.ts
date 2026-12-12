import type { AiAdapter, TipFinding } from "./types";

/** AI mock: returns the approved template text unchanged. */
export class MockAiAdapter implements AiAdapter {
  readonly provider = "mock";
  async rewordTip({ templateText }: { finding: TipFinding; templateText: string }) {
    return { text: templateText };
  }
}
