# TWD + Riot: a mini tutorial

A small todo app built with [Riot](https://riot.js.org/) ([riot](https://www.npmjs.com/package/riot) on npm) and tested with [TWD (Test While Developing)](https://twd.dev/). Use it to see what TWD gives you, one step at a time.

<!-- Add a GIF of the TWD sidebar here, as in the VanJS and Hybrids examples:
![TWD sidebar running in-browser tests in a Riot todo app: a test fills in the form and creates a todo, and then all the tests run](docs/twd-sidebar.gif)
-->

The tests click through the real app in the browser. No backend is running: TWD mocks every request.

| Step | What you get |
|---|---|
| [1. Watch tests in the browser](#1-watch-tests-in-the-browser) | A sidebar next to your app that runs tests while you code |
| [2. Read a test](#2-read-a-test) | Mock the API, use the page, check the result |
| [3. Run them headlessly](#3-run-them-headlessly) | The same tests in the terminal, ready for CI |
| [4. Contract testing](#4-contract-testing) | Mocks that cannot drift from your OpenAPI spec |
| [5. Code coverage](#5-code-coverage) | Which lines your tests never reach |
| [6. Video of a test](#6-video-of-a-test) | A clip for whoever reviews your pull request |
| [7. All of it in CI](#7-all-of-it-in-ci) | Two short GitHub Actions workflows |

## Start

```sh
npm install
npm run dev
```

Open <http://localhost:5173>. The TWD sidebar is on the left.

You don't need an API to run the tests. To use the app by hand, run `npm run serve:dev` instead: it also starts a JSON Server on port 3001.

## 1. Watch tests in the browser

In the sidebar:

- Press **Run All**, or the play button next to one test.
- Set **Speed** to 300 or 600 ms to follow each step.
- Click through the log of a test to see every query, event and assertion.

Now edit [`src/twd-tests/todoList.twd.test.ts`](src/twd-tests/todoList.twd.test.ts) and save. The page reloads with your change, ready to run again.

All it takes is one plugin in [`vite.config.ts`](vite.config.ts), and it only runs in the dev server:

```ts
twd({
  testFilePattern: '/**/*.twd.test.ts',
  search: true, // filter box
  pace: true, // speed selector
}),
```

## 2. Read a test

Most tests have three parts: mock, act and check. This is a shorter version of one in `todoList.twd.test.ts`:

```ts
it("should delete a todo", async () => {
  // 1. Mock the API, always before the visit
  await twd.mockRequest("getTodoList", {
    method: "GET",
    url: "/api/todos",
    response: todoListMock,
    status: 200,
  });
  await twd.mockRequest("deleteTodo", {
    method: "DELETE",
    url: "/api/todos/1",
    response: null,
    status: 204,
  });

  // 2. Use the page as a person would
  await twd.visit("/todos");
  const deleteButtons = await screenDom.findAllByRole("button", { name: "Delete" });
  await userEvent.click(deleteButtons[0]);

  // 3. Check what happened
  await twd.waitForRequest("deleteTodo");
});
```

The queries come from [Testing Library](https://testing-library.com/docs/queries/about/), so they find elements by role, label or text.

Riot renders plain DOM elements by default, with no Shadow DOM, so the usual `screenDom` queries find everything. Riot keeps the component tag as a `<div is="todos-view">` element, which does not change how queries work.

### Riot and Vite

The `.riot` components are compiled by [`rollup-plugin-riot`](https://www.npmjs.com/package/rollup-plugin-riot), the plugin used by the official [riot/vite-spa-template](https://github.com/riot/vite-spa-template), with [`@riotjs/compiler`](https://www.npmjs.com/package/@riotjs/compiler). It works with Vite 8 in the dev server and in `vite build`.

The component scripts in this example are JavaScript, as in the official template. The Riot compiler accepts TypeScript in `<script>`, but it leaves the type syntax in its output, and Vite does not treat `.riot` modules as TypeScript. A `<script lang="ts">` with type annotations fails in the browser during development. The API client and the tests are TypeScript.

### Routing and `twd.visit`

The pages use [`@riotjs/route`](https://www.npmjs.com/package/@riotjs/route), the router of the official template, in [`src/app.riot`](src/app.riot). It listens to `popstate`, which `twd.visit` dispatches, so `twd.visit("/todos")` works.

`twd.visit` first moves to a temporary path and then to the target path. The temporary path matches no route, so the current view is unmounted, and the target view is mounted again. Each visit starts fresh: the Home counter is back to 0 and the Todos view loads the list again. No state reset is needed between tests.

If a view stayed mounted when visiting the same path, its state would carry over from the previous test. In that case, reset it in `beforeEach`, or visit another page first.

More: [writing tests](https://twd.dev/writing-tests) and [API mocking](https://twd.dev/api-mocking).

## 3. Run them headlessly

```sh
npm run test:ci
```

[`twd-cli`](https://twd.dev/ci-execution) starts the dev server, runs the tests in headless Chrome and stops the server. It writes a report to `.twd/report/index.html`.

Some useful options:

```sh
# Only the tests whose name matches
npx twd-cli run --test "create a todo"

# Look for flaky tests: slow down the CPU and repeat
npx twd-cli run --cpu-throttle 6 --repeat 5
```

Lint the tests in seconds, without a browser:

```sh
npm run lint:twd
```

## 4. Contract testing

A mock can be wrong and the test still passes. To avoid that, `twd-cli` checks every mock against [`contracts/todos-3.0.json`](contracts/todos-3.0.json), the OpenAPI spec of the API.

Try it. In [`src/twd-tests/mocks/todoList.json`](src/twd-tests/mocks/todoList.json), add a field to the first todo that the API does not have:

```diff
  "id": "1",
+ "rocket": true,
  "title": "Learn TWD",
```

Run `npm run test:ci` again. The tests still pass, but the run now fails:

```
MOCK ✗ GET /todos (200): mock "getTodoList"
  → response[0].rocket: unexpected property "rocket"
```

The setup is in [`twd.config.json`](twd.config.json):

```json
"contracts": [
  {
    "source": "./contracts/todos-3.0.json",
    "baseUrl": "/api",
    "mode": "error",
    "strict": true
  }
]
```

You will also see warnings for responses the spec does not describe, such as a 204 with no content. They don't fail the run.

More: [contract testing](https://twd.dev/contract-testing).

## 5. Code coverage

`npm run test:ci` also collects coverage. Print it, or open it as a page:

```sh
npm run collect:coverage:text
npm run collect:coverage:html   # then open coverage/index.html
```

If `npm run dev` is still running, stop it first. `twd-cli` would use that server, which has no coverage turned on.

nyc leaves `.riot` files out of its reports by default, so the coverage scripts pass `--extension .riot`.

Look at the uncovered lines rather than the total. In `todos-view.riot` they show which error cases have no test yet: a good first one to write yourself.

More: [coverage](https://twd.dev/coverage).

## 6. Video of a test

```sh
npx twd-cli run --record --test "create a todo"
```

This needs [ffmpeg](https://ffmpeg.org/) 8 or later. You get one clip per test in `.twd/report/recordings/`, without the sidebar.

In a pull request, add the `record` label. The recording workflow then records the tests the branch added and comments a link to the videos.

The size and speed of the clips are under `record` in `twd.config.json`.

More: [recording](https://twd.dev/recording).

## 7. All of it in CI

| Workflow | When it runs | What it does |
|---|---|---|
| [`twd-tests.yml`](.github/workflows/twd-tests.yml) | Pushes and pull requests to `main` | Lints and runs the tests, comments the contract report on the pull request and prints the coverage |
| [`twd-record.yml`](.github/workflows/twd-record.yml) | A pull request gets the `record` label | Records the tests the branch added and comments a link to the videos |

## Project structure

```
contracts/               # OpenAPI spec the mocks are checked against
src/
├── api/                 # API client
├── components/          # todo-card component
├── views/               # Home, About and Todos views
├── app.riot             # Header, navigation and the @riotjs/route routes
├── main.ts              # Mounts the app
├── riot.d.ts            # Types for imports of .riot files
├── index.css            # Styles
└── twd-tests/           # TWD tests and their mocks
twd.config.json          # twd-cli: dev server, contracts, coverage and recording
```

## Other commands

| Command | What it does |
|---|---|
| `npm run build` | Type-checks and builds for production, without TWD or its service worker |
| `npm run preview` | Serves the production build |
| `npm run type-check` | Type-checks the TypeScript files |
| `npm run serve` | Starts only the JSON Server |

## Learn more

- [TWD documentation](https://twd.dev/)
- [Riot documentation](https://riot.js.org/documentation/)
- The same idea in other frameworks: [VanJS](https://github.com/BRIKEV/twd-vanjs-example), [Hybrids](https://github.com/BRIKEV/twd-hybrids-example), [Gea](https://github.com/BRIKEV/twd-gea-example), [Vue](https://github.com/BRIKEV/twd-vue-example) and [Solid](https://github.com/BRIKEV/twd-solid-example)
