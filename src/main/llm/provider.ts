// D06: reserved main-only contract, no implementation before the T0 product gate.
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
