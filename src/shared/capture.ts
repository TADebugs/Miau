export type CapturePermissionStatus = "granted" | "denied" | "unknown";
export type CaptureReason =
  | "disabled"
  | "consent-required"
  | "paused"
  | "snoozed"
  | "permission-required"
  | "unknown-window"
  | "blocked-window"
  | "window-changed"
  | "cancelled"
  | "busy"
  | "indicator-unavailable"
  | "platform-unavailable"
  | "capture-failed"
  | "invalid-input";
export interface CaptureWindow {
  id: string;
  app: string;
  title: string;
}
export interface CaptureState {
  enabled: boolean;
  consented: boolean;
  paused: boolean;
  snoozedUntil: number;
  permission: CapturePermissionStatus;
  phase: "idle" | "permission" | "listing" | "preparing" | "capturing";
  indicatorToken: string | null;
  windows: CaptureWindow[];
  blocklist: string[];
  lastResult: CaptureReason | "checked" | null;
}
export type CaptureCommand =
  | { type: "enable"; consentVersion: number }
  | { type: "disable" }
  | { type: "permission" }
  | { type: "refresh" }
  | { type: "capture"; id: string }
  | { type: "cancel" }
  | { type: "snooze" }
  | { type: "unsnooze" }
  | { type: "blocklist"; terms: string[] };
export type CaptureResult =
  | { ok: true; state: CaptureState }
  | { ok: false; reason: CaptureReason; state: CaptureState };
