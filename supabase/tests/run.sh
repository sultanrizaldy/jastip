#!/usr/bin/env bash
# Builds a throwaway database, applies bootstrap + migrations + seed, runs supabase/tests/*.test.sql.
# Needs a reachable Postgres 15+ (PGHOST/PGPORT/PGUSER/PGPASSWORD) with contrib extensions.
set -euo pipefail
cd "$(dirname "$0")/.."

DB="${TEST_DB:-jastip_test}"
PSQL=(psql -X -q -v ON_ERROR_STOP=1)

"${PSQL[@]}" -d postgres -c "drop database if exists \"$DB\" with (force)" -c "create database \"$DB\""
run() { "${PSQL[@]}" -d "$DB" -f "$1"; }

run tests/bootstrap.sql
for f in migrations/*.sql; do echo "migrate $f"; run "$f"; done
run seed.sql

fail=0
for t in tests/*.test.sql; do
  echo "test    $t"
  if ! "${PSQL[@]}" -o /dev/null -d "$DB" -f tests/helpers.sql -f "$t" 2>&1; then fail=1; fi
done
[ "$fail" = 0 ] && echo "ALL DB TESTS PASSED"
exit $fail
