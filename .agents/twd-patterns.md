# TWD Project Patterns

## Project Configuration

- **Framework**: Riot (`riot`) + Vite, with `rollup-plugin-riot` and `@riotjs/compiler` for the `.riot` files
- **Router**: `@riotjs/route`
- **Vite base path**: /
- **Dev server port**: 5173
- **App URL**: http://localhost:5173
- **Dev command**: npm run dev
- **Default branch**: main
- **Entry point**: src/main.ts
- **Public folder**: public
- **Type-check command**: npm run type-check
- **Test lint**: npm run lint:twd
- **Closing run**: full suite

### Runner Commands

twd-cli drives its own headless browser and starts the app with `npm run dev:ci -- --strictPort` (`webServer` in `twd.config.json`). A dev server that is already up is used and left running.

```bash
# Run all tests
npm run test:ci

# Run specific tests by name (matches "suite > test", case-insensitive; repeatable)
npx twd-cli run --test "should display the todo list"
npx twd-cli run --test "should create" --test "should delete"

# Only the tests this branch added or changed
npx twd-cli run --changed-since origin/main

# Record a run to video (one clip per matched test, needs ffmpeg)
npx twd-cli run --record --test "should display the todo list"

# Lint TWD tests, applying the safe fixes (no dev server needed)
npx twd-lint --fix
```

Every run writes `.twd/report/`: `run.json` (the result), `summary.md` and `index.html`. The folder is replaced on each run.

## Standard Imports

```typescript
import { twd, userEvent, screenDom, expect } from "twd-js";
import { describe, it, beforeEach, afterEach } from "twd-js/runner";
```

Tests live in `src/twd-tests/*.twd.test.ts`, with JSON mocks in `src/twd-tests/mocks/`.

## Queries

Riot renders plain DOM elements by default, with no Shadow DOM. Use `screenDom`. Component tags stay in the DOM as `<div is="todos-view">`.

## Components

Components are `.riot` files in `src/views/` and `src/components/`. Their `<script>` blocks are JavaScript: the Riot compiler leaves TypeScript syntax in its output and Vite does not treat `.riot` modules as TypeScript, so type annotations in a component script fail in the dev server. `src/api/`, `src/main.ts` and the tests are TypeScript.

## Visit Paths

```typescript
await twd.visit("/");
await twd.visit("/todos");
```

The app uses `@riotjs/route` in `src/app.riot`, which listens to `popstate`, so `twd.visit()` works. `twd.visit()` first moves to a temporary path that matches no route, which unmounts the current view, and then to the target path, which mounts the view again. Every visit starts fresh: the Home counter starts at 0 and the Todos view loads the list again. No state reset is needed between tests.

## Standard beforeEach / afterEach

```typescript
beforeEach(() => {
  twd.clearRequestMockRules();
});

afterEach(() => {
  twd.clearRequestMockRules();
});
```

Mock `GET /api/todos` with the new list before an action that changes a todo: after a create or a delete, the view loads the list again.

## API Service Types

Service/API types are located in: `src/api/`

Read files in this folder to understand endpoint URLs and response shapes when writing mock data.

## Contract Validation

`twd.config.json` validates mocks under `/api` against `contracts/todos-3.0.json` in strict `error` mode: a mock response that does not match the spec fails the run.

## Coverage

nyc reports skip `.riot` files by default. The `collect:coverage:*` scripts pass `--extension .ts --extension .riot`.
