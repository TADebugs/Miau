# Dependencies

For reviewers: measured initial runtime footprint.

Status: Active · Last updated: 2026-09-12

| Package                | Purpose                                                 | Installed footprint on this Mac         |
| ---------------------- | ------------------------------------------------------- | --------------------------------------- |
| React 19.3.0           | UI runtime                                              | 260 KiB                                 |
| React DOM 19.3.0       | DOM rendering                                           | 7,984 KiB                               |
| Scheduler (transitive) | React scheduler                                         | 120 KiB                                 |
| Electron 44.3.0        | Prescribed desktop runtime, devDependency for packaging | 314,732 KiB including downloaded binary |

Measured with du -sk. Tooling: electron-vite 5, compatible Vite 7/React plugin 5, TypeScript, ESLint, Prettier, Vitest 4.1.11, Playwright, electron-builder. Exact versions in package-lock.json. No storage, validation, updater or provider SDK added. Audit: zero vulnerabilities after replacing vulnerable Vitest 3 with 4.1.11.

M4a adds a first-party Swift executable using macOS system frameworks, not a third-party runtime dependency. Its arm64 development binary is 141,552 bytes on 2026-09-25; Xcode command-line tools are build-time only. Capture requires macOS14+. Packaged capture remains disabled until lead-owned packaging/identity review. No npm packages changed.

## Not filled in

Signed package/download size: not produced. Future dependency choices require purpose/size review.
