const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createServer } = require('../server');

const TICKETS_PATH = path.join(__dirname, '..', 'data', 'tickets.json');
const ORIGINAL_TICKETS = fs.readFileSync(TICKETS_PATH, 'utf8');

async function withServer(run) {
  fs.writeFileSync(TICKETS_PATH, ORIGINAL_TICKETS);

  const server = createServer();
  await new Promise(resolve => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    await run(baseUrl);
  } finally {
    await new Promise(resolve => server.close(resolve));
    fs.writeFileSync(TICKETS_PATH, ORIGINAL_TICKETS);
  }
}

test('GET /api/health returns ok', async () => {
  await withServer(async baseUrl => {
    const response = await fetch(`${baseUrl}/api/health`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(body, { ok: true });
  });
});

test('GET /api/tickets returns tickets newest first', async () => {
  await withServer(async baseUrl => {
    const response = await fetch(`${baseUrl}/api/tickets`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.count, 6);
    assert.deepEqual(body.tickets.map(ticket => ticket.id), [1006, 1001, 1005, 1002, 1003, 1004]);
  });
});

test('GET /api/tickets filters by status', async () => {
  await withServer(async baseUrl => {
    const response = await fetch(`${baseUrl}/api/tickets?status=open`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(body.tickets.map(ticket => ticket.id), [1006, 1001, 1003]);
  });
});

test('GET /api/tickets filters by search query', async () => {
  await withServer(async baseUrl => {
    const response = await fetch(`${baseUrl}/api/tickets?q=billing`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(body.tickets.map(ticket => ticket.id), [1002]);
  });
});

test('GET /api/tickets filters by assignee', async () => {
  await withServer(async baseUrl => {
    const response = await fetch(`${baseUrl}/api/tickets?assignee=avery`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(body.tickets.map(ticket => ticket.id), [1006, 1003]);
  });
});

test('GET /api/tickets filters by unassigned tickets', async () => {
  await withServer(async baseUrl => {
    const response = await fetch(`${baseUrl}/api/tickets?assignee=unassigned`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(body.tickets.map(ticket => ticket.id), [1005, 1002]);
  });
});

test('GET /api/tickets combines status and assignee filters', async () => {
  await withServer(async baseUrl => {
    const response = await fetch(`${baseUrl}/api/tickets?status=open&assignee=avery`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(body.tickets.map(ticket => ticket.id), [1006, 1003]);
  });
});

test('PATCH /api/tickets/:id/status updates a ticket status', async () => {
  await withServer(async baseUrl => {
    const response = await fetch(`${baseUrl}/api/tickets/1003/status`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'resolved' })
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.ticket.status, 'resolved');

    const detailResponse = await fetch(`${baseUrl}/api/tickets/1003`);
    const detailBody = await detailResponse.json();
    assert.equal(detailBody.ticket.status, 'resolved');
  });
});

test('PATCH /api/tickets/:id/assignee updates a ticket assignee', async () => {
  await withServer(async baseUrl => {
    const response = await fetch(`${baseUrl}/api/tickets/1002/assignee`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ assignee: 'Avery' })
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.ticket.assignee, 'Avery');

    const detailResponse = await fetch(`${baseUrl}/api/tickets/1002`);
    const detailBody = await detailResponse.json();
    assert.equal(detailBody.ticket.assignee, 'Avery');

    const unassignResponse = await fetch(`${baseUrl}/api/tickets/1002/assignee`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ assignee: null })
    });
    const unassignBody = await unassignResponse.json();

    assert.equal(unassignResponse.status, 200);
    assert.equal(unassignBody.ticket.assignee, null);
  });
});

test('PATCH /api/tickets/:id/assignee returns 404 for missing tickets', async () => {
  await withServer(async baseUrl => {
    const response = await fetch(`${baseUrl}/api/tickets/9999/assignee`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ assignee: 'Avery' })
    });
    const body = await response.json();

    assert.equal(response.status, 404);
    assert.equal(body.error, 'Ticket not found');
  });
});

test('PATCH /api/tickets/:id/assignee rejects invalid assignees', async () => {
  await withServer(async baseUrl => {
    const response = await fetch(`${baseUrl}/api/tickets/1003/assignee`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ assignee: 'Jordan' })
    });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error, 'Invalid assignee');
  });
});

test('PATCH /api/tickets/:id/status rejects invalid statuses', async () => {
  await withServer(async baseUrl => {
    const response = await fetch(`${baseUrl}/api/tickets/1003/status`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'waiting-on-customer' })
    });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error, 'Invalid status');
  });
});
