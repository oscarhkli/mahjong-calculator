.PHONY: check deps-lint journeys journeys-local

SKIPPED_JOURNEYS := About|exposed|meld box|chow cannot|pong or a kong|one kong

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

journeys-local:
	@set -e; \
	if curl --silent --output /dev/null http://localhost:4173/; then echo "port 4173 already answers: stop the stale server first"; exit 1; fi; \
	dir=$$(mktemp -d); \
	trap 'kill $$pid 2>/dev/null || true; rm -r "$${dir:?}"' EXIT; \
	BASE_PATH=/mahjong-calculator/ npx vite build --outDir "$$dir" --logLevel error; \
	BASE_PATH=/mahjong-calculator/ npx vite preview --port 4173 --strictPort --outDir "$$dir" >/dev/null & pid=$$!; \
	curl --silent --fail --retry 30 --retry-delay 1 --retry-connrefused --output /dev/null http://localhost:4173/mahjong-calculator/; \
	JOURNEY_BASE_URL=http://localhost:4173/mahjong-calculator/ npx playwright test --grep-invert "$(SKIPPED_JOURNEYS)"
