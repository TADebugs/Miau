import Foundation
import CoreGraphics
import Darwin

@main struct CaptureHelper {
    static func main() async {
        do {
            try disableCoreDumps()
            let request = try readRequest()
            switch request.command {
            case "permission":
                try writeJSON(["permission": CGPreflightScreenCaptureAccess() ? "granted" : "denied"], limit: request.limits.metadataMaxBytes)
            case "requestPermission":
                let granted = CGRequestScreenCaptureAccess()
                try writeJSON(["permission": granted ? "granted" : "denied"], limit: request.limits.metadataMaxBytes)
            case "windows":
                try writeJSON(Array(try metadata(request).prefix(request.limits.windowLimit)), limit: request.limits.metadataMaxBytes)
            case "capture":
                guard #available(macOS 14.0, *) else { throw Failure.failed }
                FileHandle.standardOutput.write(try await capture(request))
            default: throw Failure.invalid
            }
        } catch {
            let reason = (error as? Failure)?.rawValue ?? Failure.failed.rawValue
            FileHandle.standardOutput.write(Data("{\"error\":\"\(reason)\"}".utf8))
            exit(1)
        }
    }
}
