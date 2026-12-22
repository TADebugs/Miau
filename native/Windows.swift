import Foundation
import AppKit
import CoreGraphics
import ScreenCaptureKit
import ImageIO
import UniformTypeIdentifiers

func metadata(_ request: Request) throws -> [Target] {
    guard CGPreflightScreenCaptureAccess() else { throw Failure.permission }
    guard let entries = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] else { throw Failure.failed }
    return entries.compactMap { entry in
        guard let id = entry[kCGWindowNumber as String] as? UInt32,
              let pid = entry[kCGWindowOwnerPID as String] as? Int32,
              let title = entry[kCGWindowName as String] as? String,
              let app = entry[kCGWindowOwnerName as String] as? String,
              let layer = entry[kCGWindowLayer as String] as? Int, layer == 0,
              let running = NSRunningApplication(processIdentifier: pid),
              let bundle = running.bundleIdentifier else { return nil }
        let target = Target(id: id, pid: pid, bundleId: bundle, app: app, title: title)
        guard (try? validateTarget(target, request: request)) != nil else { return nil }
        return target
    }
}
func revalidate(_ target: Target, request: Request) throws {
    try validateTarget(target, request: request)
    try checkBlocklist(target, request: request)
    guard let current = try metadata(request).first(where: { $0.id == target.id }), current == target else { throw Failure.changed }
}
@available(macOS 14.0, *)
func capture(_ request: Request) async throws -> Data {
    guard let target = request.target else { throw Failure.invalid }
    try revalidate(target, request: request)
    let content = try await SCShareableContent.excludingDesktopWindows(true, onScreenWindowsOnly: true)
    guard let window = content.windows.first(where: { $0.windowID == target.id }),
          let owner = window.owningApplication, owner.processID == target.pid,
          owner.bundleIdentifier == target.bundleId, window.title == target.title,
          window.isOnScreen, window.frame.width > 0, window.frame.height > 0,
          window.frame.width.isFinite, window.frame.height.isFinite else { throw Failure.changed }
    let filter = SCContentFilter(desktopIndependentWindow: window)
    let configuration = SCStreamConfiguration()
    let ratio = min(1.0, Double(request.limits.maxEdge) / max(window.frame.width, window.frame.height))
    configuration.width = max(1, Int(window.frame.width * ratio))
    configuration.height = max(1, Int(window.frame.height * ratio))
    configuration.showsCursor = false
    configuration.capturesAudio = false
    configuration.ignoreShadowsSingleWindow = true
    try revalidate(target, request: request)
    let image = try await SCScreenshotManager.captureImage(contentFilter: filter, configuration: configuration)
    try revalidate(target, request: request)
    guard image.width <= request.limits.maxEdge, image.height <= request.limits.maxEdge else { throw Failure.failed }
    let data = NSMutableData()
    guard let destination = CGImageDestinationCreateWithData(data, UTType.jpeg.identifier as CFString, 1, nil) else { throw Failure.failed }
    CGImageDestinationAddImage(destination, image, [kCGImageDestinationLossyCompressionQuality: request.limits.jpegQuality] as CFDictionary)
    guard CGImageDestinationFinalize(destination), data.length <= request.limits.maxBytes else { throw Failure.failed }
    try revalidate(target, request: request)
    return data as Data
}
