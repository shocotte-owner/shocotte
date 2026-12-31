# Laravel / core コンテナ

.PHONY: check-core
check-core:
	$(COMPOSE) exec -T core composer check

.PHONY: test
test:
	cp -n core/.env.testing.example core/.env.testing || true
	@$(SCRIPT_ENV) $(MAKE_BIN)/sync-test-env-ports.sh
	$(COMPOSE) exec -T -e APP_ENV=testing core php artisan test
	$(COMPOSE) exec -T web npm run build

.PHONY: seed-demo
seed-demo:
	$(COMPOSE) run --rm core php artisan db:seed --class=Database\\Seeders\\DemoContentSeeder

.PHONY: seed-demo-default
seed-demo-default: seed-demo
	$(COMPOSE) run --rm core php artisan migrate --force
	$(COMPOSE) run --rm core php artisan db:seed --class=Database\\Seeders\\Demo\\DefaultThemeDemoSeeder

.PHONY: seed-demo-journal
seed-demo-journal: seed-demo
	$(COMPOSE) run --rm core php artisan migrate --force
	$(COMPOSE) run --rm core php artisan db:seed --class=Database\\Seeders\\Demo\\JournalThemeDemoSeeder

.PHONY: seed-admin-dummy
seed-admin-dummy:
	$(COMPOSE) run --rm $(if $(DUMMY_TARGET),-e ADMIN_DUMMY_TARGET=$(DUMMY_TARGET),) core php artisan db:seed --class=Database\\Seeders\\Dummy\\AdminDummySeeder

.PHONY: seed-admin-dummy-purge
seed-admin-dummy-purge:
	$(COMPOSE) run --rm $(if $(DUMMY_TARGET),-e ADMIN_DUMMY_TARGET=$(DUMMY_TARGET),) core php artisan db:seed --class=Database\\Seeders\\Dummy\\AdminDummyPurgeSeeder
