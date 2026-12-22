// Main-only inference contract. D21 waived the time gate; capture safety is still required.
export interface AdviceResult {
  text: string;
  inputTokens: number;
  outputTokens: number;
}
export interface Provider {
  readonly name: string;
  advise(input: {
    imageB64: string;
    prompt: string;
    signal: AbortSignal;
  }): Promise<AdviceResult>;
}
