#!/bin/sh
set -eu

# Railway runs this script directly so npm doesn't stay resident alongside Next.
export MALLOC_ARENA_MAX="${MALLOC_ARENA_MAX:-2}"
node scripts/check-railway-env.mjs
exec node --optimize-for-size ./node_modules/next/dist/bin/next start --hostname 0.0.0.0 --port "${PORT:-3000}"
