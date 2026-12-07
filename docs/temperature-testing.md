# Temperature story: unit, integration and system tests

Story: As Khushi, a working professional, I want to check the temperature I enter and resolve conflicting conditions so that I can get outfit ideas suited to my plans without accidental input mistakes.

## Map before implementation

| Code | Responsibility and seam |
|---|---|
| `temperature.js`: `evaluate()` | Pure reading validation and condition classification; smallest useful unit. The invalid-input path has no external calls to mock. |
| `temperature.js`: `createInput()`, returned `edit()`, `evaluate()`, `convert()` | Retain the original reading across display-unit changes. |
| `experience.js`: `findStyleIdeas()` | Controller: clears feedback/old ideas, validates, waits for a choice, then invokes the suggestion model and renderer. |
| `experience.js`: `clearTemperatureFeedback()`, `clearStyleIdeas()` | Clear stale state and displayed feedback. |
| `core.js`: `suggest()` | Real outfit rules, using available test wardrobe items and confirmed conditions. |
| `experience.js`: `renderSuggestions()` | Renders the model result to the suggestions view. |
| `index.html` | Temperature, unit, conditions, submit control, inline error and conflict-choice buttons. |

The boundaries are form events → controller → temperature validation → outfit suggestions → rendered DOM. The controller and pure model functions already existed; no application behavior was changed for these tests.

## The three tests

1. `tests/temperature-story/unit.test.js`: calls real `evaluate()` with 500°F. Checks an error and absence of usable classification. No mocks are needed for a pure function.
2. `tests/temperature-story/integration.test.js`: calls real `findStyleIdeas()` directly inside an isolated browser page, using real temperature, suggestion and rendering dependencies. Conflicting 92°F/Chilly must initially pause; continuing must produce cold-condition ideas containing the blazer. Asserts the DOM and unchanged demo/personal storage. No model, controller or renderer is mocked.
3. `tests/temperature-story/system.test.js`: uses Playwright to select options, fill the temperature, submit and click conflict choices through the visible page. Runs S1–S4 in sequence so S2 checks removal of an existing suggestion.

Both browser tests use `browser-fixture.js`: a temporary loopback server on a random port, a new ephemeral browser context, five synthetic demo garments, no saved looks, an empty synthetic personal wardrobe, and external network requests blocked. They never connect to production or use a person's browser profile. All application HTML/scripts are loaded normally. Closing each test destroys its browser state and server.

## Setup and commands

Node 20+ is required for Playwright. The existing test framework remains Node's built-in `node:test`; Playwright 1.62.1 is an exact development dependency for browser driving.

```sh
npm install
npx playwright install chromium
npm run test:unit
npm run test:integration
npm run test:system
```

Run the three together with `npm run test:story`. Run the existing regression suite with `npm test`. Run everything with:

```sh
node --test tests/*.test.js tests/temperature-story/*.test.js
```

If using installed Google Chrome instead of downloading Chromium, set `PLAYWRIGHT_CHANNEL=chrome` first. In PowerShell: `$env:PLAYWRIGHT_CHANNEL='chrome'`.

## Actual run on November 10, 2026

The local run used the available bundled Node and Playwright with installed Chrome. `NODE_PATH` pointed to the bundled dependency directory; normal project installs use the commands above.

```text
PASS integration: controller waits for confirmation, then real suggestions and renderer preserve Chilly with a layer
PASS system: S1–S4 work through the real browser form, including both conflict choices
S1 PASS: 68°F/Mild shows ideas without feedback.
S2 PASS: 500°F shows inline error and clears the S1 card.
S3 PASS: waits for choice; Continue keeps Chilly/layer; Switch selects Hot without layer.
S4 PASS: Rain and blank temperature generate ideas without feedback.
PASS unit: evaluate rejects 500°F instead of classifying it as Hot
tests 3; pass 3; fail 0
```

These were actual automated browser runs, distinct from manual scenario execution. The first run had no failures, so no test-versus-code correction was needed. Full combined output is generated at `test-results/temperature-story-run.txt`. Browser screenshots are generated under `test-results/temperature-story/`: S1-valid, S2-invalid, S3-conflict, S3-continue, S3-switch and S4-rain. Generated results and node_modules are ignored by Git.
