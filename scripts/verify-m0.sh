#!/bin/sh
set -eu
npm run typecheck
npm run lint
npm test
npm run test:e2e
