# Agent notes

- Run `make check` before pushing. It runs the dependency check, format, lint, typecheck, tests and build.
- `src/scoring/**` is pure: it may not import `react`, `react-dom` or anything under `ui/`. Lint enforces it.
- A new npm package needs the human's approval. `make deps-lint` fails until the human edits `deps.allow`.
