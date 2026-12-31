# PHPUnit 横断の E2E（Playwright）— 詳細は docs/E2E_RUNTIME.md / make/bin/e2e-*.sh

.PHONY: test-e2e
test-e2e:
	@$(SCRIPT_ENV) $(MAKE_BIN)/e2e-run.sh

.PHONY: e2e-snapshot-mysql
e2e-snapshot-mysql:
	@$(SCRIPT_ENV) $(MAKE_BIN)/e2e-snapshot-mysql.sh

.PHONY: e2e-verify-mysql-unchanged
e2e-verify-mysql-unchanged:
ifndef SNAPSHOT
	$(error SNAPSHOT is required)
endif
	@SNAPSHOT="$(SNAPSHOT)" $(SCRIPT_ENV) $(MAKE_BIN)/e2e-verify-mysql-unchanged.sh

.PHONY: e2e-prepare-storage
e2e-prepare-storage:
	@$(SCRIPT_ENV) $(MAKE_BIN)/e2e-prepare-storage.sh

.PHONY: e2e-core-migrate
e2e-core-migrate:
	$(COMPOSE) exec -T core php artisan config:clear --env=e2e
	$(COMPOSE) exec -T core php artisan migrate:fresh --seed --force --env=e2e
