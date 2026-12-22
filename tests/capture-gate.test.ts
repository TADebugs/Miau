import { describe, expect, it } from "vitest";
import { CONFIG } from "../src/shared/config";
import {
  canCapture,
  knownWindow,
  sameWindow,
  type GateInput,
} from "../src/main/capture/canCapture";
import { isCaptureCommand } from "../src/main/capture/validation";
const target = {
  id: 42,
  pid: 123,
  bundleId: "com.example.editor",
  app: "Editor",
  title: "Untitled",
};
const base: GateInput = {
  enabled: true,
  consented: true,
  paused: false,
  snoozedUntil: 0,
  now: 10,
  cancelled: false,
  permission: "granted",
  stage: "capture",
  target,
  blocklist: CONFIG.blocklist,
};
describe("single capture gate", () => {
  it.each([
    [{ enabled: false }, "disabled"],
    [{ consented: false }, "consent-required"],
    [{ paused: true }, "paused"],
    [{ snoozedUntil: 11 }, "snoozed"],
    [{ cancelled: true }, "cancelled"],
    [{ permission: "denied" }, "permission-required"],
    [{ target: undefined }, "unknown-window"],
  ])("denies %j", (change, reason) =>
    expect(canCapture({ ...base, ...change } as GateInput)).toBe(reason),
  );
  it.each([
    "Bank account",
    "SIGN IN",
    "ｌｏｇｉｎ",
    "lo\u200bgin",
    "Private Browsing",
  ])("blocks %s", (title) => {
    expect(canCapture({ ...base, target: { ...target, title } })).toBe(
      "blocked-window",
    );
  });
  it("matches bundle and app names, not just titles", () => {
    expect(
      canCapture({
        ...base,
        target: { ...target, bundleId: "com.1password.app" },
      }),
    ).toBe("blocked-window");
    expect(
      canCapture({ ...base, target: { ...target, app: "Bitwarden" } }),
    ).toBe("blocked-window");
  });
  it("denies missing, control-character, and oversized metadata", () => {
    for (const title of [
      "",
      " ",
      "a".repeat(CONFIG.captureTextMaxChars + 1),
      "hello\nworld",
    ])
      expect(knownWindow({ ...target, title })).toBe(false);
    expect(knownWindow({ ...target, pid: NaN })).toBe(false);
    expect(sameWindow(target, { ...target, pid: 456 })).toBe(false);
  });
  it("allows permission registration without capturing or requiring a target", () => {
    expect(
      canCapture({
        ...base,
        stage: "permission",
        permission: "unknown",
        target: undefined,
      }),
    ).toBeUndefined();
    expect(canCapture(base)).toBeUndefined();
  });
  it("accepts saving a full custom blocklist again with retained defaults", () => {
    const terms = Array.from(
      { length: CONFIG.captureBlocklistLimit },
      (_, index) => `custom-${index}`,
    );
    expect(
      isCaptureCommand({
        type: "blocklist",
        terms: [...CONFIG.blocklist, ...terms],
      }),
    ).toBe(true);
    expect(
      isCaptureCommand({
        type: "blocklist",
        terms: [...terms, "one-too-many"],
      }),
    ).toBe(false);
  });
  it("validates exact consent and command payloads", () => {
    for (const value of [
      null,
      [],
      {},
      { type: "enable", consentVersion: 0 },
      { type: "disable", extra: 1 },
      { type: "capture", id: "42" },
      { type: "blocklist", terms: [""] },
      { type: "blocklist", terms: ["a\nb"] },
    ])
      expect(isCaptureCommand(value)).toBe(false);
    expect(
      isCaptureCommand({
        type: "enable",
        consentVersion: CONFIG.captureConsentVersion,
      }),
    ).toBe(true);
  });
});
