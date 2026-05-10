# AGENTS.md

## Repository expectations

- Inspect `README.md`, `EXERCISE.md`, `docs/WORKFLOW.md`, `server.js`, `public/app.js`, `public/index.html`, and `tests/api.test.js` before changing code.
- Keep changes small and reviewable.
- Do not add dependencies unless explicitly approved.
- Use Node.js built-in APIs and the existing project structure.
- Run `npm test` after backend changes.
- Manually smoke test the browser flow after frontend changes.
- Before finalizing, summarize changed files, validation performed, and risks.

## Coding conventions

- Keep API responses as JSON.
- Use lowercase machine values for statuses and assignee query params.
- Keep user-facing labels title-cased in the UI.
- Validate inputs on PATCH routes.
- Prefer explicit helper functions over large inline conditionals.

## Pull request expectations

- PR title should describe the user-visible behavior.
- PR body should include Summary, Validation, and Risks.
- The diff should be narrow enough for a reviewer to understand in a few minutes.
