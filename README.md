# Codex PR SupportDesk Practice

This is a dependency-free full-stack practice app for preparing for a Codex Deployment Engineering interview.

The app simulates a small customer support ticket queue. It has:

- A Node.js backend API
- A browser frontend
- Seed ticket data
- API tests using Node's built-in test runner
- A GitHub Actions workflow
- An `AGENTS.md` file with Codex working instructions

## Requirements

- macOS or Linux terminal
- Node.js 20+
- Git
- A GitHub account
- Optional but recommended: GitHub CLI (`gh`)
- Codex CLI
- Access to the Codex app / Codex web

## Run locally

```bash
npm test
npm start
```

Open:

```text
http://localhost:3000
```

## Current API

```text
GET /api/health
GET /api/tickets
GET /api/tickets?status=open
GET /api/tickets?q=billing
GET /api/tickets/:id
PATCH /api/tickets/:id/status
```

## Exercise

See `EXERCISE.md`.

## Workflow practice

See `docs/WORKFLOW.md` for the intended CLI + GitHub + Codex app flow.
