// D03: registration must be orchestrated through canCapture before any capture is added.
export interface CapturePermission {
  status(): Promise<"granted" | "denied" | "unknown">;
  register(): Promise<void>;
  openSettings(): Promise<void>;
  readonly requiresRestartAfterGrant: boolean;
}
