#!/usr/bin/env bash
# Basic smoke test: does the app build, does the expected content land in the
# bundle, and does the built site actually serve. Not a deep test — just
# "did it crash" / "did this change land".
#
# Usage: bash scripts/smoke-test.sh ["expected substring in built output"]
set -euo pipefail
cd "$(dirname "$0")/.."

EXPECT="${1:-Reimbursement Analytics}"
PORT=4173

echo "==> Building..."
npm run build

test -f dist/index.html || { echo "FAIL: dist/index.html missing"; exit 1; }

echo "==> Checking built bundle for expected content: \"$EXPECT\""
if ! grep -rl --include="*.js" -- "$EXPECT" dist/assets/ >/dev/null 2>&1; then
  echo "FAIL: expected content '$EXPECT' not found in build output"
  exit 1
fi

echo "==> Starting preview server on port $PORT..."
# npm doesn't forward signals to the vite process it spawns, so cleanup has to
# target the port directly rather than npm's own PID.
npm run preview -- --port "$PORT" --strictPort &
trap 'lsof -ti:'"$PORT"' -sTCP:LISTEN | xargs -r kill 2>/dev/null || true' EXIT

echo "==> Waiting for preview server..."
for _ in $(seq 1 20); do
  if curl -sf "http://localhost:$PORT/" -o /dev/null; then
    break
  fi
  sleep 0.5
done

STATUS=$(curl -s -o /dev/null -w "%{http_code}" "http://localhost:$PORT/")
if [ "$STATUS" != "200" ]; then
  echo "FAIL: preview server returned HTTP $STATUS"
  exit 1
fi

if ! curl -s "http://localhost:$PORT/" | grep -q '<script'; then
  echo "FAIL: no script tag served — page shell looks broken"
  exit 1
fi

echo "PASS: build ok, preview responded 200, marker '$EXPECT' found in build output."
