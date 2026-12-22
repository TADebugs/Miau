#!/bin/sh
set -eu
npm run typecheck
npm run lint
npm test
npm run test:e2e
printf '%s\n' 'Automated T0 checks PASS. Human checkpoint: click-through over another app, physical dragging and monitor unplug.'
