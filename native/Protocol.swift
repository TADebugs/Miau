import Foundation
import AppKit
import Darwin

struct Target: Codable, Equatable {
    let id: UInt32
    let pid: Int32
    let bundleId: String
    let app: String
    let title: String
}
struct Limits: Decodable {
    let maxBytes: Int
    let metadataMaxBytes: Int
    let maxEdge: Int
    let windowLimit: Int
    let textMaxChars: Int
    let termMaxChars: Int
    let blocklistLimit: Int
    let jpegQuality: Double
}
struct Request: Decodable {
    let command: String
    let parentPid: Int32
    let limits: Limits
    let target: Target?
    let blocklist: [String]?
}
enum Failure: String, Error {
    case invalid = "invalid-input"
    case permission = "permission-required"
    case unknown = "unknown-window"
    case changed = "window-changed"
    case blocked = "blocked-window"
    case failed = "capture-failed"
}
func disableCoreDumps() throws {
    var limit = rlimit(rlim_cur: 0, rlim_max: 0)
    guard setrlimit(RLIMIT_CORE, &limit) == 0 else { throw Failure.failed }
}
func readRequest() throws -> Request {
    // A fixed protocol ceiling bounds input before JSON-provided limits are trusted.
    let ceiling = 256 * 1024
    var data = Data()
    while let chunk = try FileHandle.standardInput.read(upToCount: 4096), !chunk.isEmpty {
        guard data.count + chunk.count <= ceiling else { throw Failure.invalid }
        data.append(chunk)
    }
    let request = try JSONDecoder().decode(Request.self, from: data)
    let l = request.limits
    guard request.parentPid > 0, l.maxBytes > 0, l.maxBytes <= 16 * 1024 * 1024,
          l.metadataMaxBytes > 0, l.metadataMaxBytes <= ceiling,
          l.maxEdge > 0, l.maxEdge <= 4096, l.windowLimit > 0, l.windowLimit <= 1000,
          l.textMaxChars > 0, l.textMaxChars <= 4096, l.termMaxChars > 0,
          l.termMaxChars <= l.textMaxChars, l.blocklistLimit > 0, l.blocklistLimit <= 1000,
          l.jpegQuality > 0, l.jpegQuality <= 1 else { throw Failure.invalid }
    return request
}
func normalized(_ value: String) -> String {
    String(value.precomposedStringWithCompatibilityMapping.unicodeScalars.filter { $0.properties.generalCategory != .format }).lowercased().trimmingCharacters(in: .whitespacesAndNewlines)
}
func safeText(_ value: String, max: Int) -> Bool {
    !normalized(value).isEmpty && value.utf16.count <= max &&
    !value.unicodeScalars.contains { CharacterSet.controlCharacters.contains($0) }
}
func validateTarget(_ target: Target, request: Request) throws {
    guard target.id > 0, target.pid > 0, target.pid != request.parentPid,
          target.pid != ProcessInfo.processInfo.processIdentifier,
          [target.bundleId, target.app, target.title].allSatisfy({ safeText($0, max: request.limits.textMaxChars) })
    else { throw Failure.unknown }
}
func checkBlocklist(_ target: Target, request: Request) throws {
    guard let terms = request.blocklist, terms.count <= request.limits.blocklistLimit,
          terms.allSatisfy({ safeText($0, max: request.limits.termMaxChars) }) else { throw Failure.invalid }
    let fields = [target.bundleId, target.app, target.title].map(normalized)
    if terms.contains(where: { term in fields.contains(where: { $0.contains(normalized(term)) }) }) {
        throw Failure.blocked
    }
}
func writeJSON<T: Encodable>(_ value: T, limit: Int) throws {
    let data = try JSONEncoder().encode(value)
    guard data.count <= limit else { throw Failure.failed }
    FileHandle.standardOutput.write(data)
}
