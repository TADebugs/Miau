import type { CapturePermissionStatus } from "../../shared/capture";
export interface WindowTarget {
  id: number;
  pid: number;
  bundleId: string;
  app: string;
  title: string;
}
export interface CapturePlatform {
  permission(): Promise<CapturePermissionStatus>;
  requestPermission(signal: AbortSignal): Promise<CapturePermissionStatus>;
  windows(signal: AbortSignal): Promise<WindowTarget[]>;
  capture(
    target: WindowTarget,
    blocklist: readonly string[],
    signal: AbortSignal,
  ): Promise<Buffer>;
}
