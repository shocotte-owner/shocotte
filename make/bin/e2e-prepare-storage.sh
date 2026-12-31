#!/usr/bin/env bash

set -euo pipefail
# shellcheck source=lib.sh
source "$(dirname "$0")/lib.sh"

cp -n core/.env.e2e.example core/.env.e2e || true
"$(dirname "$0")/sync-test-env-ports.sh"
"${COMPOSE[@]}" exec -T core sh -c "mkdir -p \
  ${E2E_STORAGE_PATH}/app/public/media \
  ${E2E_STORAGE_PATH}/app/private \
  ${E2E_STORAGE_PATH}/app/site-initialize-backups \
  ${E2E_STORAGE_PATH}/framework/sessions \
  ${E2E_STORAGE_PATH}/framework/views \
  ${E2E_STORAGE_PATH}/framework/cache \
  ${E2E_STORAGE_PATH}/logs"
