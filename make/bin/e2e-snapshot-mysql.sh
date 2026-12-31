#!/usr/bin/env bash

set -euo pipefail
# shellcheck source=lib.sh
source "$(dirname "$0")/lib.sh"

"${COMPOSE[@]}" exec -T db mysql -u shocotte -p"${DB_PASSWORD}" shocotte -N -e \
  "SELECT 'articles', COUNT(*) FROM articles UNION ALL SELECT 'pages', COUNT(*) FROM pages UNION ALL SELECT 'media', COUNT(*) FROM media;"
