# PR-first Codex workflow

This practice repo is designed to help you rehearse a real Codex Deployment Engineering screen.

## Tool responsibilities

### Terminal / local CLI

Use Terminal for local developer operations:

- unzip project
- run tests
- start the app
- run Git commands
- run Codex CLI inside the repo

### Codex CLI

Use Codex CLI for local repo understanding and implementation:

- inspect architecture
- explain current behavior
- propose a minimal plan
- edit files
- run tests
- summarize the diff

### GitHub

Use GitHub for collaboration workflow:

- host the repo
- create a draft PR before implementation
- review the diff
- watch CI checks
- add PR comments
- merge when ready

### Codex app / Codex web

Use the Codex app for cloud-style tasks and PR-context work:

- connect GitHub repo
- review the PR with repository context
- ask Codex to identify bugs or missing tests
- optionally ask Codex to push fixes back to the branch

## Exercise branch

Suggested branch name:

```text
exercise/assignee-triage
```

## Draft PR title

```text
Exercise: add assignee triage workflow
```

## Draft PR starter body

```md
## Context
This is a practice PR for using Codex across the local CLI, GitHub, and the Codex app.

## Planned work
- Add assignee filtering to the ticket API.
- Add reassignment API endpoint.
- Add Assignee filter and reassignment control to the UI.
- Add API tests.

## Validation plan
- Run `npm test`.
- Manually test assignee filtering in the browser.
- Use Codex app / GitHub PR context to review the diff.
```
