import { mkdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath, URL } from "node:url";
import process from "node:process";
import console from "node:console";
import { join } from "node:path";

if (process.platform !== "darwin" || !["arm64", "x64"].includes(process.arch)) {
  console.error("Native capture helper requires macOS on arm64 or x64.");
  process.exit(1);
}
const root = fileURLToPath(new URL("../", import.meta.url));
const output = join(root, "out/native");
mkdirSync(output, { recursive: true });
const target = `${process.arch === "arm64" ? "arm64" : "x86_64"}-apple-macos14.0`;
const result = spawnSync(
  "xcrun",
  [
    "swiftc",
    "-parse-as-library",
    "-O",
    "-target",
    target,
    "-module-cache-path",
    join(root, ".tools/swift-module-cache"),
    ...["Protocol.swift", "Windows.swift", "Main.swift"].map((name) =>
      join(root, "native", name),
    ),
    "-o",
    join(output, "miau-capture"),
  ],
  { stdio: "inherit" },
);
if (result.error || result.status !== 0) process.exit(1);
