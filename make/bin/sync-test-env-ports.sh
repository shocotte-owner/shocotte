#!/usr/bin/env bash
# .env.testing / .env.e2e のホスト公開 URL を make の WEB_PORT / CORE_PORT に合わせる
set -euo pipefail
# shellcheck source=lib.sh
source "$(dirname "$0")/lib.sh"

sync_file() {
  local file="$1"
  if [[ ! -f "$file" ]]; then
    return 0
  fi

  local front="http://127.0.0.1:${WEB_PORT}"
  local app="http://127.0.0.1:${CORE_PORT}"
  local sanctum="localhost:${WEB_PORT},127.0.0.1:${WEB_PORT}"

  # GNU sed（WSL / Linux）。キー行だけ差し替える
  sed -i \
    -e "s|^APP_URL=.*|APP_URL=${app}|" \
    -e "s|^SHOCOTTE_FRONT_URL=.*|SHOCOTTE_FRONT_URL=${front}|" \
    -e "s|^SANCTUM_STATEFUL_DOMAINS=.*|SANCTUM_STATEFUL_DOMAINS=${sanctum}|" \
    "$file"
}

sync_file core/.env.testing
sync_file core/.env.e2e
