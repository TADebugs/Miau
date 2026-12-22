import { CONFIG } from "../../shared/config";
export function createIndicator() {
  let pending: { token: string; ready: () => void } | undefined;
  return {
    acknowledge(token: string) {
      if (pending?.token === token) pending.ready();
    },
    wait(token: string, signal: AbortSignal): Promise<void> {
      return new Promise((resolve, reject) => {
        let lead: ReturnType<typeof setTimeout> | undefined;
        const cleanup = () => {
          clearTimeout(timeout);
          clearTimeout(lead);
          signal.removeEventListener("abort", abort);
          pending = undefined;
        };
        const abort = () => {
          cleanup();
          reject(new Error("cancelled"));
        };
        const timeout = setTimeout(() => {
          cleanup();
          reject(new Error("indicator-unavailable"));
        }, CONFIG.captureIndicatorTimeoutMs);
        pending = {
          token,
          ready: () => {
            if (lead) return;
            lead = setTimeout(() => {
              cleanup();
              resolve();
            }, CONFIG.captureIndicatorLeadMs);
          },
        };
        signal.addEventListener("abort", abort, { once: true });
        if (signal.aborted) abort();
      });
    },
  };
}
