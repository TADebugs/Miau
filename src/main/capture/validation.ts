import { CONFIG } from "../../shared/config";
import type { CaptureCommand } from "../../shared/capture";
export function isCaptureCommand(value: unknown): value is CaptureCommand {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  const keys = Object.keys(v).sort().join(",");
  switch (v.type) {
    case "enable":
      return (
        keys === "consentVersion,type" &&
        v.consentVersion === CONFIG.captureConsentVersion
      );
    case "capture":
      return (
        keys === "id,type" &&
        typeof v.id === "string" &&
        /^[0-9a-f-]{36}$/.test(v.id)
      );
    case "blocklist":
      return (
        keys === "terms,type" &&
        Array.isArray(v.terms) &&
        v.terms.length <=
          CONFIG.captureBlocklistLimit + CONFIG.blocklist.length &&
        v.terms.filter(
          (term) =>
            !CONFIG.blocklist.some((defaultTerm) => defaultTerm === term),
        ).length <= CONFIG.captureBlocklistLimit &&
        v.terms.every(
          (term) =>
            typeof term === "string" &&
            !!term.trim() &&
            term.length <= CONFIG.captureTermMaxChars &&
            !/\p{Cc}/u.test(term),
        )
      );
    case "disable":
    case "permission":
    case "refresh":
    case "cancel":
    case "snooze":
    case "unsnooze":
      return keys === "type";
    default:
      return false;
  }
}
