# Next.js / web コンテナ

.PHONY: check-web
check-web:
	$(COMPOSE) exec -T web npm run prebuild
	$(COMPOSE) exec -T web npm run format
	$(COMPOSE) exec -T web npm run typecheck
	$(COMPOSE) exec -T web npm run check:rsc
	$(COMPOSE) exec -T web npm run lint
	$(COMPOSE) exec -T web npm run test:unit

.PHONY: theme-brief
theme-brief:
ifndef SLUG
	$(error SLUG is required. Example: make theme-brief SLUG=corporation)
endif
	$(COMPOSE) exec -T web npx tsx scripts/export-theme-ai-brief.ts --slug $(SLUG)
