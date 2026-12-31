#!/usr/bin/env bash

set -euo pipefail
# shellcheck source=lib.sh
source "$(dirname "$0")/lib.sh"

if [[ -z "${SNAPSHOT:-}" ]]; then
  echo "SNAPSHOT is required" >&2
  exit 1
fi

current="$(mktemp)"
trap 'rm -f "${current}"' EXIT

"$(dirname "$0")/e2e-snapshot-mysql.sh" > "${current}"

if ! diff -q "${SNAPSHOT}" "${current}" >/dev/null; then
  echo "E2E が開発 MySQL を汚染しました（件数が変わっています）:"
  echo "  before:"
  cat "${SNAPSHOT}"
  echo "  after:"
  cat "${current}"
  exit 1
fi
