#!/bin/sh
set -e

API_URL="${VITE_API_URL:-${VITE_API_BASE_URL:-}}"
APP_PORT="${PORT:-80}"

cat <<EOF > /app/dist/env-config.js
window.__ENV__ = {
  VITE_API_URL: "${API_URL}",
  VITE_API_BASE_URL: "${API_URL}"
};
EOF

echo "[Frontend] Serving Warung TOC on port ${APP_PORT} (VITE_API_URL=${API_URL:-<relative>})"
exec serve -s dist -l "${APP_PORT}"
