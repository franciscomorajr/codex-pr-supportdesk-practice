# Exercise: Add assignee triage workflow

You are working on a simple full-stack support ticket app. Support managers want to triage the queue by assignee and quickly reassign tickets.

## User story

As a support lead, I want to filter tickets by assignee and reassign a ticket from the detail panel, so that I can balance work across agents.

## Acceptance criteria

### Backend

1. `GET /api/tickets?assignee=avery` returns only tickets assigned to Avery.
2. `GET /api/tickets?assignee=mina` returns only tickets assigned to Mina.
3. `GET /api/tickets?assignee=luis` returns only tickets assigned to Luis.
4. `GET /api/tickets?assignee=unassigned` returns only tickets with no assignee.
5. `assignee=all` or no assignee param returns all tickets.
6. Assignee filtering combines with existing `status` and `q` filters.
7. Add `PATCH /api/tickets/:id/assignee`.
8. The PATCH route accepts `{ "assignee": "Avery" }`, `{ "assignee": "Mina" }`, `{ "assignee": "Luis" }`, or `{ "assignee": null }`.
9. Invalid assignees return HTTP 400.
10. Missing tickets return HTTP 404.

### Frontend

1. Add an Assignee dropdown with All, Avery, Mina, Luis, and Unassigned.
2. Changing the Assignee dropdown refreshes the ticket list.
3. Assignee filtering should work with Status and Search.
4. In the ticket detail panel, add a reassignment control.
5. Reassigning a ticket should refresh the list and selected ticket detail.
6. Show a helpful error if reassignment fails.

### Tests

Add API tests for:

1. `assignee=avery`
2. `assignee=unassigned`
3. combined `status=open&assignee=avery`
4. successful `PATCH /api/tickets/:id/assignee`
5. invalid assignee returns 400

## Seed data expectations

From `data/tickets.json`:

```text
Avery:      1006, 1003
Mina:       1001
Luis:       1004
Unassigned: 1005, 1002
```

Expected examples:

```text
GET /api/tickets?assignee=avery
=> 1006, 1003

GET /api/tickets?assignee=unassigned
=> 1005, 1002

GET /api/tickets?status=open&assignee=avery
=> 1006, 1003
```

## Constraints

- Do not add dependencies.
- Keep the app dependency-free.
- Keep the implementation small.
- Use the PR-first workflow in `docs/WORKFLOW.md`.
