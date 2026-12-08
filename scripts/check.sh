#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

if [[ $# -gt 1 || ( $# -eq 1 && "$1" != '--api' ) ]]; then
    echo 'Usage: bash scripts/check.sh [--api]' >&2
    exit 2
fi

printf '\n== Docker configuration ==\n'
docker compose config --quiet

printf '\n== PHP syntax ==\n'
docker compose exec -T app sh -ec 'find src config tests -type f -name "*.php" -print0 | xargs -0 -n 1 php -l'

printf '\n== Backend checks ==\n'
docker compose exec -T app php tests/run.php

printf '\n== Frontend lint and build ==\n'
docker compose exec -T frontend npm run lint
docker compose exec -T frontend npm run build

if [[ ${1:-} == '--api' ]]; then
    printf '\n== HTTP health check ==\n'
    curl --fail --silent --show-error --max-time 15 http://localhost:8081/api/ping
    printf '\n\n== API integration tests (creates test data) ==\n'
    python3 -B backend/tests/ticket_access.py
    python3 -B backend/tests/admin_users.py
fi

printf '\nAll requested checks passed.\n'
