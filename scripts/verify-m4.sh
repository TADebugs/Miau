#!/bin/sh
set -eu
npm run typecheck
npm run lint
npm test
npm run test:e2e
printf '%s\n' 'M4a automated checks PASS. Human checkpoint: native one-window capture, real permission denial/grant/restart, indicator visibility, and target-change cancellation. No live capture or inference is claimed tested.'
