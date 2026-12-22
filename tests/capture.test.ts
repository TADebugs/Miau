import { afterEach, describe, expect, it, vi } from "vitest";
import { CONFIG } from "../src/shared/config";
import { createCaptureService } from "../src/main/capture/service";
import type { CaptureState } from "../src/shared/capture";
import type { CapturePlatform } from "../src/main/capture/platform";
const target = {
  id: 42,
  pid: 123,
  bundleId: "com.example.editor",
  app: "Editor",
  title: "Untitled",
};
afterEach(() => vi.useRealTimers());
function harness() {
  let paused = false,
    visible = true,
    acknowledge = true;
  const bytes = Buffer.from([255, 216, 255, 217]);
  const platform: CapturePlatform = {
    permission: vi.fn(async () => "granted" as const),
    requestPermission: vi.fn(async () => "granted" as const),
    windows: vi.fn(async () => [{ ...target }]),
    capture: vi.fn(async () => bytes),
  };
  const events: CaptureState[] = [];
  const service = createCaptureService({
    platform,
    paused: () => paused,
    visible: () => visible,
    changed: (state) => {
      events.push(state);
      if (acknowledge && state.phase === "preparing" && state.indicatorToken)
        service.acknowledge(state.indicatorToken);
    },
  });
  async function prepare() {
    await service.command({
      type: "enable",
      consentVersion: CONFIG.captureConsentVersion,
    });
    await service.command({ type: "refresh" });
    return service.status().windows[0]!.id;
  }
  return {
    service,
    platform,
    bytes,
    events,
    prepare,
    pause: () => {
      paused = true;
      service.pauseChanged();
    },
    hide: () => {
      visible = false;
    },
    noAck: () => {
      acknowledge = false;
    },
  };
}
describe("capture orchestration", () => {
  it("has no startup effects and refuses unconsented requests", async () => {
    const h = harness();
    expect(h.service.status()).toMatchObject({
      enabled: false,
      consented: false,
      permission: "unknown",
    });
    for (const type of ["permission", "refresh"])
      expect(await h.service.command({ type })).toMatchObject({
        ok: false,
        reason: "disabled",
      });
    expect(h.platform.requestPermission).not.toHaveBeenCalled();
    expect(h.platform.windows).not.toHaveBeenCalled();
    expect(h.platform.capture).not.toHaveBeenCalled();
  });
  it("never captures when enabling, requesting permission, or listing", async () => {
    const h = harness();
    await h.prepare();
    await h.service.command({ type: "permission" });
    expect(h.platform.capture).not.toHaveBeenCalled();
  });
  it("requires a rendered indicator then captures once, clears bytes, returns no image", async () => {
    vi.useFakeTimers();
    const h = harness();
    const id = await h.prepare();
    const pending = h.service.command({ type: "capture", id });
    expect(h.platform.capture).not.toHaveBeenCalled();
    expect(h.service.status().phase).toBe("preparing");
    await vi.advanceTimersByTimeAsync(CONFIG.captureIndicatorLeadMs);
    const result = await pending;
    expect(result).toMatchObject({
      ok: true,
      state: {
        lastResult: "checked",
        phase: "idle",
        windows: [],
        indicatorToken: null,
      },
    });
    expect(h.platform.capture).toHaveBeenCalledTimes(1);
    expect(h.bytes.every((byte) => byte === 0)).toBe(true);
    expect(JSON.stringify(result)).not.toContain("image");
  });
  it.each(["disable", "cancel", "snooze", "blocklist"])(
    "%s cancels during indicator wait",
    async (type) => {
      vi.useFakeTimers();
      const h = harness();
      const id = await h.prepare();
      const pending = h.service.command({ type: "capture", id });
      await h.service.command(
        type === "blocklist" ? { type, terms: ["editor"] } : { type },
      );
      await vi.runAllTimersAsync();
      expect(await pending).toMatchObject({ ok: false, reason: "cancelled" });
      expect(h.platform.capture).not.toHaveBeenCalled();
    },
  );
  it("global pause cancels immediately", async () => {
    vi.useFakeTimers();
    const h = harness();
    const id = await h.prepare();
    const pending = h.service.command({ type: "capture", id });
    h.pause();
    await vi.runAllTimersAsync();
    expect(await pending).toMatchObject({ ok: false, reason: "cancelled" });
    expect(h.platform.capture).not.toHaveBeenCalled();
  });
  it("denies missing indicator acknowledgment and hidden companion", async () => {
    vi.useFakeTimers();
    const h = harness();
    const id = await h.prepare();
    h.noAck();
    const pending = h.service.command({ type: "capture", id });
    await vi.advanceTimersByTimeAsync(CONFIG.captureIndicatorTimeoutMs);
    expect(await pending).toMatchObject({
      ok: false,
      reason: "indicator-unavailable",
    });
    const id2 = await h.prepare();
    h.hide();
    expect(await h.service.command({ type: "capture", id: id2 })).toMatchObject(
      { ok: false, reason: "indicator-unavailable" },
    );
    expect(h.platform.capture).not.toHaveBeenCalled();
  });
  it.each(["changed", "blocked", "missing"])(
    "denies %s target after selection",
    async (change) => {
      vi.useFakeTimers();
      const h = harness();
      const id = await h.prepare();
      vi.mocked(h.platform.windows).mockResolvedValue(
        change === "missing"
          ? []
          : [
              {
                ...target,
                title: change === "blocked" ? "Bank account" : "Other file",
              },
            ],
      );
      const pending = h.service.command({ type: "capture", id });
      await vi.advanceTimersByTimeAsync(CONFIG.captureIndicatorLeadMs);
      expect((await pending).ok).toBe(false);
      expect(h.platform.capture).not.toHaveBeenCalled();
    },
  );
  it("omits blocked windows, preserves default blocklist, invalidates old selections", async () => {
    const h = harness();
    const id = await h.prepare();
    await h.service.command({ type: "blocklist", terms: ["other"] });
    expect(h.service.status().blocklist).toEqual([
      ...CONFIG.blocklist,
      "other",
    ]);
    expect(await h.service.command({ type: "capture", id })).toMatchObject({
      ok: false,
      reason: "unknown-window",
    });
    vi.mocked(h.platform.windows).mockResolvedValue([
      { ...target, title: "Bank account" },
    ]);
    await h.service.command({ type: "refresh" });
    expect(h.service.status().windows).toEqual([]);
  });
  it("rejects concurrent captures and discards late output after cancellation", async () => {
    vi.useFakeTimers();
    const h = harness();
    const id = await h.prepare();
    let finish!: (data: Buffer) => void;
    vi.mocked(h.platform.capture).mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    const pending = h.service.command({ type: "capture", id });
    expect(await h.service.command({ type: "refresh" })).toMatchObject({
      ok: false,
      reason: "busy",
    });
    await vi.advanceTimersByTimeAsync(CONFIG.captureIndicatorLeadMs);
    await h.service.command({ type: "cancel" });
    finish(h.bytes);
    expect(await pending).toMatchObject({ ok: false, reason: "cancelled" });
    expect(h.bytes.every((byte) => byte === 0)).toBe(true);
  });
  it("fails closed after permission revocation", async () => {
    vi.useFakeTimers();
    const h = harness();
    const id = await h.prepare();
    vi.mocked(h.platform.permission).mockResolvedValue("denied");
    const pending = h.service.command({ type: "capture", id });
    await vi.advanceTimersByTimeAsync(CONFIG.captureIndicatorLeadMs);
    expect(await pending).toMatchObject({
      ok: false,
      reason: "permission-required",
    });
    expect(h.platform.capture).not.toHaveBeenCalled();
  });
});
