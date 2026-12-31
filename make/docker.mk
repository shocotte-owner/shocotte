# Docker Compose（開発スタック）

.PHONY: dev
dev:
	$(LOCAL_COMPOSE_ENV) $(WEB_MCP_ENV) $(COMPOSE) up

.PHONY: dev-d
dev-d:
	$(LOCAL_COMPOSE_ENV) $(WEB_MCP_ENV) $(COMPOSE) up -d

.PHONY: down
down:
	$(COMPOSE) down --remove-orphans

.PHONY: shell
shell:
	$(COMPOSE) exec $(or $(SERVICE),core) sh

.PHONY: mysql
mysql:
	$(COMPOSE) exec db mysql -u shocotte -p$(DB_PASSWORD) shocotte

.PHONY: setup
setup:
	cp -n .env.example .env || true
	cp -n core/.env.example core/.env || true
	cp -n core/.env.e2e.example core/.env.e2e || true
	cp -n core/.env.testing.example core/.env.testing || true
	@$(SCRIPT_ENV) $(MAKE_BIN)/sync-test-env-ports.sh
	cp -n web/.env.example web/.env.local || true
	$(COMPOSE) up -d --wait db
	$(COMPOSE) run --rm --no-deps core sh -c 'test -f vendor/autoload.php || composer install --no-interaction --prefer-dist'
	$(LOCAL_COMPOSE_ENV) $(COMPOSE) run --rm --no-deps core php artisan package:discover --ansi
	$(COMPOSE) run --rm --no-deps web sh -c 'test -d node_modules || npm install'
	$(COMPOSE) run --rm --no-deps web npm run prebuild
	@test -L core/public/storage || \
		$(LOCAL_COMPOSE_ENV) $(COMPOSE) run --rm --no-deps core php artisan storage:link
	@test -f core/storage/oauth-private.key && test -f core/storage/oauth-public.key || \
		$(LOCAL_COMPOSE_ENV) $(COMPOSE) run --rm --no-deps core php artisan passport:keys
	@grep -qE '^APP_KEY=.+' core/.env || \
		$(LOCAL_COMPOSE_ENV) $(COMPOSE) run --rm --no-deps core php artisan key:generate
	$(LOCAL_COMPOSE_ENV) $(COMPOSE) run --rm --no-deps core php artisan migrate --seed

.PHONY: dev-core-up
dev-core-up:
	$(LOCAL_COMPOSE_ENV) $(COMPOSE) up -d --force-recreate core
	sleep 3
	$(LOCAL_COMPOSE_ENV) $(COMPOSE) exec -T core php artisan config:clear

.PHONY: e2e-core-up
e2e-core-up:
	SHOCOTTE_ADMIN_PATH=admin APP_ENV=e2e APP_STORAGE_PATH=$(E2E_STORAGE_PATH) $(COMPOSE) up -d --force-recreate core

.PHONY: reset-local
reset-local:
	CONFIRM=$(CONFIRM) $(SCRIPT_ENV) $(MAKE_BIN)/dev-reset.sh

.PHONY: migrate-seed
migrate-seed:
	$(LOCAL_COMPOSE_ENV) $(COMPOSE) run --rm --no-deps core php artisan migrate --seed
