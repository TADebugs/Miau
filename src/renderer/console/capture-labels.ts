import type { CaptureReason } from "../../shared/capture";
export const captureLabels: Record<CaptureReason | "checked", string> = {
  disabled: "Window capture is off.",
  "consent-required": "Enable capture with your consent first.",
  paused: "Your companion is paused. Resume it before checking a window.",
  snoozed: "Window capture is snoozed.",
  "permission-required": "Screen Recording permission is required.",
  "unknown-window": "Refresh the list and select an available window.",
  "blocked-window":
    "This window matches your blocklist and cannot be captured.",
  "window-changed": "The window changed. Refresh and choose it again.",
  cancelled: "Capture cancelled.",
  busy: "A capture operation is already running.",
  "indicator-unavailable":
    "Capture stopped because the visible indicator is unavailable.",
  "platform-unavailable": "Window capture is unavailable on this platform.",
  "capture-failed": "The window check could not finish. Try again.",
  "invalid-input": "Check your selection or blocklist and try again.",
  checked:
    "Window checked. The image was immediately discarded. Advice is not connected yet.",
};

export const consentParagraphs = [
  "You choose one window from an app-and-title list. Only ‘Check this window’ captures its image, in memory, and immediately discards it. No image is saved or sent over the network. Advice is not connected yet.",
  "The cat shows a visible capture indicator. You can cancel, disable, or snooze capture. Blocklists cannot detect all sensitive content; check your chosen window first.",
  "Enabling and permission requests do not capture. Consent expires when you quit Miau.",
];
