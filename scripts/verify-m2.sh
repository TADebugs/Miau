#!/bin/sh
set -eu
npm run typecheck
npm run lint
npm test
npm run test:e2e
printf '%s\n' 'Automated T0 checks PASS. Human checkpoint: actual idle/wake, visual animation and week-long T0 trial.'
