.PHONY: check deps-lint journeys

check: deps-lint
	npm run format:check
	npm run lint
	npm run typecheck
	npm test
	npm run build

deps-lint:
	@got=$$(jq -r '.dependencies,.devDependencies|keys[]' package.json); \
	added=$$(printf '%s\n' "$$got" | grep -vxF -f deps.allow | tr '\n' ' '); \
	missing=$$(printf '%s\n' "$$got" | grep -vxF -f - deps.allow | tr '\n' ' '); \
	if [ -n "$$added$$missing" ]; then echo "npm packages differ from deps.allow (added: $$added missing: $$missing): a new npm package needs the human's approval; edit deps.allow"; exit 1; fi

journeys:
	npx playwright test
