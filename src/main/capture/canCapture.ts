import { CONFIG } from "../../shared/config";
import type {
  CaptureReason,
  CapturePermissionStatus,
} from "../../shared/capture";
import type { WindowTarget } from "./platform";
export const normalize = (value: string) =>
  value
    .normalize("NFKC")
    .replace(/\p{Cf}/gu, "")
    .toLowerCase();
export function knownWindow(value: unknown): value is WindowTarget {
  if (!value || typeof value !== "object") return false;
  const item = value as WindowTarget;
  return (
    Number.isSafeInteger(item.id) &&
    item.id > 0 &&
    Number.isSafeInteger(item.pid) &&
    item.pid > 0 &&
    [item.bundleId, item.app, item.title].every(
      (text) =>
        typeof text === "string" &&
        !!text.trim() &&
        text.length <= CONFIG.captureTextMaxChars &&
        !/\p{Cc}/u.test(text),
    )
  );
}
export function sameWindow(a: WindowTarget, b: WindowTarget): boolean {
  return (
    a.id === b.id &&
    a.pid === b.pid &&
    a.bundleId === b.bundleId &&
    a.app === b.app &&
    a.title === b.title
  );
}
export interface GateInput {
  enabled: boolean;
  consented: boolean;
  paused: boolean;
  snoozedUntil: number;
  now: number;
  cancelled: boolean;
  permission: CapturePermissionStatus;
  stage: "permission" | "list" | "capture";
  target?: WindowTarget;
  blocklist: readonly string[];
}
export function canCapture(input: GateInput): CaptureReason | undefined {
  if (input.cancelled) return "cancelled";
  if (!input.enabled) return "disabled";
  if (!input.consented) return "consent-required";
  if (input.paused) return "paused";
  if (input.snoozedUntil > input.now) return "snoozed";
  if (input.stage === "permission") return;
  if (input.permission !== "granted") return "permission-required";
  if (input.stage === "list") return;
  if (!knownWindow(input.target)) return "unknown-window";
  const text = normalize(
    `${input.target.bundleId}\n${input.target.app}\n${input.target.title}`,
  );
  if (input.blocklist.some((term) => text.includes(normalize(term))))
    return "blocked-window";
}
