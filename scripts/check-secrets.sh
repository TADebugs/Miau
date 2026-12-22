#!/bin/sh
set -eu
# GITLEAKS_BIN may point to a locally installed official binary.
scanner=${GITLEAKS_BIN:-gitleaks}
if ! command -v "$scanner" >/dev/null 2>&1 && [ -x .tools/gitleaks ]; then
  scanner=./.tools/gitleaks
fi
if ! command -v "$scanner" >/dev/null 2>&1; then
  printf '%s\n' 'Gitleaks is required. Install the official CLI or set GITLEAKS_BIN.' >&2
  exit 1
fi
"$scanner" git --staged --redact --no-banner
