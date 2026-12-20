#!/usr/bin/env bash
# Write .env for local dev from the running local Supabase stack.
# Usage: pnpm env:local   (run `supabase start` first)
set -euo pipefail
cd "$(dirname "$0")/.."
eval "$(supabase status -o env 2>/dev/null | grep -E '^(API_URL|DB_URL|PUBLISHABLE_KEY|SECRET_KEY)=')"
admins="$(grep -E '^BOOTSTRAP_ADMIN_EMAILS=' .env 2>/dev/null | cut -d= -f2- || true)"
cat > .env <<ENV
DATABASE_URL=${DB_URL}
SUPABASE_URL=${API_URL}
SUPABASE_PUBLISHABLE_KEY=${PUBLISHABLE_KEY}
SUPABASE_SECRET_KEY=${SECRET_KEY}
APP_URL=http://localhost:3000
BOOTSTRAP_ADMIN_EMAILS=${admins:-admin@example.com}
ENV
echo "Wrote .env for local Supabase at ${API_URL}"
