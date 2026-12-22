import type { CaptureCommand, CaptureResult, CaptureState } from "./capture";
import type { SetupCommand, SetupResult, SetupState } from "./setup";
// D25: explicit window capture checks; no inference or image-return channel.
export const CHANNELS = {
  captureStatus: "miau:capture-status",
  captureCommand: "miau:capture-command",
  captureChanged: "miau:capture-changed",
  captureReady: "miau:capture-ready",
  status: "miau:status",
  action: "miau:action",
  drag: "miau:drag",
  hitTest: "miau:hit-test",
  changed: "miau:changed",
  gaze: "miau:gaze",
  setupStatus: "miau:setup-status",
  setupCommand: "miau:setup-command",
} as const;
export interface Gaze {
  x: number;
  y: number;
}
export type CatState = "idle" | "blink" | "sleeping" | "waking" | "dragged";
export type Action =
  | "pause"
  | "resume"
  | "console"
  | "quit"
  | "nudge-on"
  | "nudge-off"
  | "dismiss"
  | "pet";
export interface Status {
  state: CatState;
  paused: boolean;
  nudgesEnabled: boolean;
  bubble: string;
  persistenceError: boolean;
}
export interface Channels {
  "miau:capture-status": { request: void; response: CaptureState };
  "miau:capture-command": { request: CaptureCommand; response: CaptureResult };
  "miau:capture-changed": { request: void; response: CaptureState };
  "miau:capture-ready": { request: string; response: void };
  "miau:setup-status": { request: void; response: SetupState };
  "miau:setup-command": { request: SetupCommand; response: SetupResult };
  "miau:status": { request: void; response: Status };
  "miau:action": { request: Action; response: Status };
  "miau:drag": {
    request: {
      phase: "start" | "move" | "end";
      screenX: number;
      screenY: number;
    };
    response: void;
  };
  "miau:hit-test": { request: boolean; response: void };
  "miau:changed": { request: void; response: Status };
  "miau:gaze": { request: void; response: Gaze };
}
export interface Api {
  captureStatus(): Promise<CaptureState>;
  captureCommand(command: CaptureCommand): Promise<CaptureResult>;
  captureReady(token: string): Promise<void>;
  subscribeCapture(callback: (state: CaptureState) => void): () => void;
  setupStatus(): Promise<SetupState>;
  setupCommand(command: SetupCommand): Promise<SetupResult>;
  subscribeGaze(callback: (gaze: Gaze) => void): () => void;
  status(): Promise<Status>;
  action(action: Action): Promise<Status>;
  drag(value: Channels["miau:drag"]["request"]): Promise<void>;
  hitTest(value: boolean): Promise<void>;
  subscribe(callback: (status: Status) => void): () => void;
}
