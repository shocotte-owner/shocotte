#!/usr/bin/env bash
# Playwright E2E 一式 — 詳細は docs/E2E_RUNTIME.md

set -euo pipefail
# shellcheck source=lib.sh
source "$(dirname "$0")/lib.sh"

BIN="$(dirname "$0")"

# 重ね掛けで trap が local に戻し合う事故を防ぐ（同時に 1 本だけ）
LOCK_DIR="${PROJECT_ROOT}/core/storage/e2e"
mkdir -p "${LOCK_DIR}"
LOCK_FILE="${LOCK_DIR}/.e2e-run.lock"
exec 9>"${LOCK_FILE}"
if ! flock -n 9; then
  echo "別の make test-e2e が実行中です。終わるまで待つか、重複起動を止めてください。" >&2
  exit 1
fi

cleanup() {
  run_make dev-core-up
  APP_ENV=local "${COMPOSE[@]}" up -d --force-recreate --no-deps --remove-orphans web
  SNAPSHOT="${snapshot}" "${BIN}/e2e-verify-mysql-unchanged.sh"
  rm -f "${snapshot}"
}

"${BIN}/e2e-prepare-storage.sh"
rm -rf web/test-results web/playwright-report

snapshot="$(mktemp)"
trap cleanup EXIT

"${BIN}/e2e-snapshot-mysql.sh" > "${snapshot}"
run_make e2e-core-up
SHOCOTTE_ADMIN_PATH=admin \
  "${COMPOSE[@]}" up -d --force-recreate --no-deps web
sleep 3
run_make e2e-core-migrate

"${COMPOSE[@]}" --profile e2e run --rm e2e npx playwright test --grep-invert @admin-path-secret

SHOCOTTE_ADMIN_PATH=e2e-secret \
  APP_ENV=e2e \
  APP_STORAGE_PATH="${E2E_STORAGE_PATH}" \
  "${COMPOSE[@]}" up -d --force-recreate core

SHOCOTTE_ADMIN_PATH=e2e-secret \
  "${COMPOSE[@]}" up -d --force-recreate --no-deps web

sleep 3
"${COMPOSE[@]}" exec -T core php artisan config:clear --env=e2e
"${COMPOSE[@]}" --profile e2e run --rm e2e npx playwright test --grep @admin-path-secret
