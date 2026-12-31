#!/usr/bin/env bash
# 開発環境の完全初期化（DB + DB 外のディスク残骸）
# 入口は make reset-local CONFIRM=1
set -euo pipefail

# shellcheck source=lib.sh
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib.sh"

if [[ "${CONFIRM:-}" != "1" ]]; then
  echo "Destructive reset. Re-run with: make reset-local CONFIRM=1" >&2
  exit 1
fi

cd "${PROJECT_ROOT}"

echo "==> migrate:fresh --seed (APP_ENV=local)"
APP_ENV=local "${COMPOSE[@]}" exec -T -e APP_ENV=local core php artisan migrate:fresh --seed --force

echo "==> clear public media uploads"
APP_ENV=local "${COMPOSE[@]}" exec -T -e APP_ENV=local core sh -c '
set -e
media=storage/app/public/media
if [ -d "$media" ]; then
  find "$media" -mindepth 1 -exec rm -rf {} +
fi
mkdir -p "$media"
echo "media cleared"
'

echo "==> keep only default / journal / _shared under web/src/themes"
for theme_dir in web/src/themes/*; do
  [[ -e "${theme_dir}" ]] || continue
  slug="$(basename "${theme_dir}")"
  case "${slug}" in
    default|journal|_shared) continue ;;
  esac
  echo "removing ${theme_dir}"
  rm -rf "${theme_dir}"
done

if [[ -d web/public/themes ]]; then
  echo "==> clear web/public/themes"
  rm -rf web/public/themes
  mkdir -p web/public/themes
fi

echo "==> clear core storage leftovers (modules archives, install temp, initialize backups)"
APP_ENV=local "${COMPOSE[@]}" exec -T -e APP_ENV=local core sh -c '
set -e
rm -rf storage/app/module-install-temp storage/app/module-install-backup
mkdir -p storage/app/module-install-temp storage/app/module-install-backup
rm -rf storage/app/site-initialize-backups
mkdir -p storage/app/site-initialize-backups
rm -rf storage/app/theme-reflect
mkdir -p storage/app/theme-reflect
if [ -d storage/app/modules ]; then
  find storage/app/modules -mindepth 1 -maxdepth 1 ! -name .gitignore -exec rm -rf {} +
fi
mkdir -p storage/app/modules
# modules_tmp（制作者の zip 置き場）は残す
echo "storage leftovers cleared (modules_tmp kept)"
'

echo "==> regenerate theme registry"
APP_ENV=local "${COMPOSE[@]}" exec -T web npm run prebuild

echo "==> done"
echo "Kept themes: default, journal, _shared. Kept: storage/app/modules_tmp"
echo "Next (optional): make seed-demo-default / pack-bundled-modules / admin module install"
