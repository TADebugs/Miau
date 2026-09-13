// D06: T0 capability names are reserved; only status is implemented in M0. No capture/key/model channel yet.
export const CHANNELS = {
  status: "miau:status",
  action: "miau:action",
  drag: "miau:drag",
  hitTest: "miau:hit-test",
  changed: "miau:changed",
} as const;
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
}
export interface Api {
  status(): Promise<Status>;
  action(action: Action): Promise<Status>;
  drag(value: Channels["miau:drag"]["request"]): Promise<void>;
  hitTest(value: boolean): Promise<void>;
  subscribe(callback: (status: Status) => void): () => void;
}
