#!/usr/bin/env bash
# Applies supabase/migrations to a throwaway local Postgres and runs supabase/tests/rls.sql.
# Needs PostgreSQL 15+ server binaries (initdb, pg_ctl). No Docker or Supabase account needed.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BIN="${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
if [[ -z "$BIN" || ! -x "$BIN/initdb" ]]; then
  echo "PostgreSQL server binaries not found. Install postgresql or set PG_BIN." >&2
  exit 1
fi

DATA="$(mktemp -d)"
SOCK="$(mktemp -d)"
RUN=()
if [[ "$(id -u)" == "0" ]]; then
  # initdb refuses to run as root; use the postgres system user.
  chown postgres "$DATA" "$SOCK"
  chmod 755 "$ROOT" 2>/dev/null || true
  RUN=(runuser -u postgres --)
fi

cleanup() {
  "${RUN[@]}" "$BIN/pg_ctl" -D "$DATA" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$DATA" "$SOCK"
}
trap cleanup EXIT

"${RUN[@]}" "$BIN/initdb" -D "$DATA" -U postgres --auth=trust >/dev/null
"${RUN[@]}" "$BIN/pg_ctl" -D "$DATA" -o "-k $SOCK -c listen_addresses=''" -w start >/dev/null

PSQL=("${RUN[@]}" "$BIN/psql" -h "$SOCK" -U postgres -d postgres -v ON_ERROR_STOP=1 -q)
"${PSQL[@]}" -f "$ROOT/supabase/tests/supabase-stub.sql"
for migration in "$ROOT"/supabase/migrations/*.sql; do
  echo "Applying $(basename "$migration")"
  "${PSQL[@]}" -f "$migration"
done
"${PSQL[@]}" -f "$ROOT/supabase/tests/rls.sql"
