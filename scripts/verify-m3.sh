#!/bin/sh
set -eu
npm run typecheck
npm run lint
npm test
npm run test:e2e
printf '%s\n' 'M3 automated checks PASS. Human checkpoint: real macOS Keychain encryption and live key verification with your own key. No capture or inference is implemented.'
