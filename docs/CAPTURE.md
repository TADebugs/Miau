# Window capture development checkpoint

For the lead and contributors testing the first memory-only window capture path.

Status: Draft · Last updated: 2026-09-25

M4a implements capture safety and a deliberate one-window check. It does not implement M4's complete capture-to-advice outcome. No inference or network transmission is connected to this path.

## Try it

1. On macOS 14 or newer with Xcode command-line tools, run `npm ci`, `npx install-electron`, `npm run build`, then `npm run dev`. The build compiles our Swift helper against macOS frameworks; it adds no third-party runtime package. Rebuild the helper after native edits.
2. Open **Window capture** in the console. Read the consent dialog and choose **I agree — enable this session**. Enabling alone does not inspect windows or capture images.
3. Click **Request Screen Recording permission**. This uses `CGRequestScreenCaptureAccess`, not a throwaway screenshot. Denial leaves the companion usable. Development permission attribution may appear under Electron, the helper or its host; verify it on this machine. Never change signing or disable OS protections to bypass denial.
4. If macOS requires a restart, quit and reopen manually, then consent again. A fresh helper is used for each operation. Grant persistence and attribution have not been validated.
5. Refresh the metadata-only window list, choose a harmless window, and click **Check this window**. Unknown, untitled, blocked and Miau-owned windows are omitted. The selected window is checked again before capture.
6. The cat displays **Capture active** before one window is captured. The JPEG is at most 1024 pixels on its longest edge and is immediately discarded. No image preview, image IPC, model call or image file is produced.
7. Disable capture, cancel in-flight work, snooze for 15 minutes, or use Command-Shift-M to pause. Locking or suspending the Mac revokes session consent. Quitting resets consent, blocklist edits and window selections.

Defaults in the blocklist cannot be removed; custom words are additional session-only protection. Matching uses app name, bundle ID and title. It cannot identify every sensitive page or image; select only content you intend to capture. Metadata rechecks reject observed changes but cannot detect every transient change or content change with an unchanged title. Cancellation discards any already-started result; it cannot undo a frame the OS has already taken.

## Implementation and evidence

- `src/main/capture/canCapture.ts`: single policy gate for explicit permission registration, metadata listing and capture stages; registration has no image path.
- `service.ts`: one operation at a time, opaque selection tokens, repeated policy/identity checks, bounded indicator acknowledgment and capture timeouts, buffer clearing.
- `src/main/capture-ipc.ts`: main-frame validation; console-only commands except companion cancel; companion-only painted-indicator acknowledgment; lifecycle cancellation.
- `native/Windows.swift`: selected-window ScreenCaptureKit filter, permission preflight and identity/blocklist rechecks; in-memory JPEG through stdout only. `native/Protocol.swift` disables helper core dumps. Main does not start a crash reporter.
- `tests/capture*.test.ts` and `tests/native.test.ts`: policy, races, malformed protocol, bounded subprocess output and cancellation. `tests/capture.e2e.ts` exercises consent and denied IPC without requesting OS permission or capturing live content.

The Electron enumeration API returns thumbnails for the requested source types; it does not take a specific window identifier as its capture argument. We avoid that multi-window image path. References: [Electron desktopCapturer](https://www.electronjs.org/docs/latest/api/desktop-capturer), [Apple single-window content filter](https://developer.apple.com/documentation/screencapturekit/sccontentfilter/init(desktopindependentwindow:)), [Apple screenshot API](https://developer.apple.com/documentation/screencapturekit/scscreenshotmanager).

## Not filled in

Actual permission grant/denial recovery, visible indicator placement, selected-window fidelity, display changes and release identity durability need human checks. Capture is deliberately unavailable in packaged apps pending lead-owned native-helper packaging/signing review. No signing configuration changed. Advice providers, spending guards and model consent are the remaining M4 work; this session's local-test consent does not authorize future cloud transmission. macOS below 14 retains T0 companionship but has no capture adapter.
