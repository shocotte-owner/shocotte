# Shocotte — タスク定義は make/*.mk
#
# コマンド一覧（make <ターゲット>）。実行時の表示は make help（既定）
#
# ── 開発 (make/docker.mk) ──────────────────────────────────────────
#   setup               初回の依存関係、環境ファイル、OAuth鍵、APP_KEY、migrate --seed
#   dev                 Docker スタック起動（フォアグラウンド）
#   dev-d               Docker スタック起動（バックグラウンド）
#   down                Docker スタック停止
#   shell               コンテナ shell（SERVICE=core|web|db。省略時 core）
#   mysql               開発 MySQL CLI
#   reset-local         開発の完全初期化（CONFIRM=1 必須。DB fresh + 取込テーマ/メディア等）
#   migrate-seed        migrate --seed（setup と同じ）
#
# ── 検品 (make/laravel.mk, make/frontend.mk, ルート) ───────────────
#   check               PHP + web の静的検品一式
#   check-core          Pint / PHPStan / PHPCS / PHPMD（core コンテナ）
#   check-web           Prettier / tsc / ESLint / web unit（web コンテナ）
#   test                PHPUnit（APP_ENV=testing）+ web build
#   test-e2e            Playwright E2E 一式（入口はこれのみ）
#
# ── テーマ CLI (make/frontend.mk) ────────────────────────────────────
#   theme-brief         AI 向けテーマ brief 出力（SLUG= 必須）
#
# ── デモ seed (make/laravel.mk) ─────────────────────────────────────
#   seed-demo           デモコンテンツ seed
#   seed-demo-default   migrate + Default テーマデモ seed
#   seed-demo-journal   migrate + Journal テーマデモ seed
#   seed-admin-dummy    管理画面ダミーデータ投入（任意 DUMMY_TARGET=articles|ec-products|list-paging|…）
#   seed-admin-dummy-purge  この seeder 分のみ削除（任意 DUMMY_TARGET=）
#
# ── E2E 補助 (make/test.mk, make/docker.mk) — 通常は test-e2e のみ ─
#   e2e-prepare-storage           .env.e2e と storage/e2e/ 準備
#   e2e-core-up                   core を APP_ENV=e2e で再作成
#   e2e-core-migrate              E2E SQLite を migrate:fresh --seed
#   e2e-snapshot-mysql          開発 MySQL 件数スナップショット出力
#   e2e-verify-mysql-unchanged  スナップショットと現状 diff（SNAPSHOT= 必須）
#
.DEFAULT_GOAL := help

include make/config.mk
include make/docker.mk
include make/laravel.mk
include make/frontend.mk
include make/test.mk
include make/help.mk
# make/optional/*.mk があれば追加で読む（無ければ何もしない）
-include $(wildcard make/optional/*.mk)

.PHONY: check
check: check-core check-web
