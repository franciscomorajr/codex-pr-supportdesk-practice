const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const TICKETS_PATH = path.join(ROOT, 'data', 'tickets.json');

function loadTickets() {
  return JSON.parse(fs.readFileSync(TICKETS_PATH, 'utf8'));
}

function saveTickets(tickets) {
  fs.writeFileSync(TICKETS_PATH, JSON.stringify(tickets, null, 2) + '\n');
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload, null, 2);
  res.writeHead(statusCode, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body)
  });
  res.end(body);
}

function sendText(res, statusCode, text, contentType = 'text/plain; charset=utf-8') {
  res.writeHead(statusCode, { 'content-type': contentType });
  res.end(text);
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 1_000_000) {
        req.destroy(new Error('Request body too large'));
      }
    });
    req.on('end', () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(error);
      }
    });
    req.on('error', reject);
  });
}

function normalize(value) {
  return String(value || '').trim().toLowerCase();
}

function sortNewestFirst(a, b) {
  return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
}

function getAllowedAssignees() {
  return new Set(['avery', 'mina', 'luis']);
}

function isAllowedAssignee(value) {
  return getAllowedAssignees().has(normalize(value));
}

function normalizeAssigneeForTicket(value) {
  if (value === null) {
    return null;
  }

  if (!isAllowedAssignee(value)) {
    return undefined;
  }

  const normalized = normalize(value);
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

function listTickets({ status = 'all', q = '', assignee = 'all' } = {}) {
  const normalizedStatus = normalize(status || 'all');
  const query = normalize(q);
  const normalizedAssignee = normalize(assignee || 'all');

  return loadTickets()
    .filter(ticket => {
      if (normalizedStatus !== 'all' && normalize(ticket.status) !== normalizedStatus) {
        return false;
      }

      if (normalizedAssignee !== 'all') {
        if (normalizedAssignee === 'unassigned') {
          if (ticket.assignee) {
            return false;
          }
        } else if (normalize(ticket.assignee) !== normalizedAssignee) {
          return false;
        }
      }

      if (!query) {
        return true;
      }

      const searchable = [
        ticket.subject,
        ticket.customer,
        ticket.email,
        ticket.category,
        ticket.latestMessage,
        ticket.priority,
        ticket.assignee || 'unassigned'
      ].map(normalize).join(' ');

      return searchable.includes(query);
    })
    .sort(sortNewestFirst);
}

function findTicketById(id) {
  return loadTickets().find(ticket => String(ticket.id) === String(id));
}

function serveStatic(req, res, pathname) {
  const relativePath = pathname === '/' ? '/index.html' : pathname;
  const filePath = path.normalize(path.join(PUBLIC_DIR, relativePath));

  if (!filePath.startsWith(PUBLIC_DIR)) {
    sendText(res, 403, 'Forbidden');
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      sendText(res, 404, 'Not found');
      return;
    }

    const ext = path.extname(filePath);
    const contentType = {
      '.html': 'text/html; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.js': 'text/javascript; charset=utf-8'
    }[ext] || 'application/octet-stream';

    res.writeHead(200, { 'content-type': contentType });
    res.end(data);
  });
}

async function handleApi(req, res, url) {
  const pathname = url.pathname;

  if (req.method === 'GET' && pathname === '/api/health') {
    sendJson(res, 200, { ok: true });
    return;
  }

  if (req.method === 'GET' && pathname === '/api/tickets') {
    const tickets = listTickets({
      status: url.searchParams.get('status') || 'all',
      q: url.searchParams.get('q') || '',
      assignee: url.searchParams.get('assignee') || 'all'
    });

    sendJson(res, 200, {
      count: tickets.length,
      tickets
    });
    return;
  }

  const ticketMatch = pathname.match(/^\/api\/tickets\/(\d+)$/);
  if (req.method === 'GET' && ticketMatch) {
    const ticket = findTicketById(ticketMatch[1]);
    if (!ticket) {
      sendJson(res, 404, { error: 'Ticket not found' });
      return;
    }
    sendJson(res, 200, { ticket });
    return;
  }

  const assigneeMatch = pathname.match(/^\/api\/tickets\/(\d+)\/assignee$/);
  if (req.method === 'PATCH' && assigneeMatch) {
    let body;
    try {
      body = await readRequestBody(req);
    } catch {
      sendJson(res, 400, { error: 'Invalid JSON body' });
      return;
    }

    const nextAssignee = normalizeAssigneeForTicket(body.assignee);

    if (nextAssignee === undefined) {
      sendJson(res, 400, { error: 'Invalid assignee' });
      return;
    }

    const tickets = loadTickets();
    const ticket = tickets.find(item => String(item.id) === String(assigneeMatch[1]));

    if (!ticket) {
      sendJson(res, 404, { error: 'Ticket not found' });
      return;
    }

    ticket.assignee = nextAssignee;
    ticket.updatedAt = new Date().toISOString();
    saveTickets(tickets);

    sendJson(res, 200, { ticket });
    return;
  }

  const statusMatch = pathname.match(/^\/api\/tickets\/(\d+)\/status$/);
  if (req.method === 'PATCH' && statusMatch) {
    let body;
    try {
      body = await readRequestBody(req);
    } catch {
      sendJson(res, 400, { error: 'Invalid JSON body' });
      return;
    }

    const allowedStatuses = new Set(['open', 'pending', 'resolved']);
    const nextStatus = normalize(body.status);

    if (!allowedStatuses.has(nextStatus)) {
      sendJson(res, 400, { error: 'Invalid status' });
      return;
    }

    const tickets = loadTickets();
    const ticket = tickets.find(item => String(item.id) === String(statusMatch[1]));

    if (!ticket) {
      sendJson(res, 404, { error: 'Ticket not found' });
      return;
    }

    ticket.status = nextStatus;
    ticket.updatedAt = new Date().toISOString();
    saveTickets(tickets);

    sendJson(res, 200, { ticket });
    return;
  }

  sendJson(res, 404, { error: 'API route not found' });
}

function createServer() {
  return http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');

    if (url.pathname.startsWith('/api/')) {
      handleApi(req, res, url).catch(error => {
        console.error(error);
        sendJson(res, 500, { error: 'Internal server error' });
      });
      return;
    }

    serveStatic(req, res, url.pathname);
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  createServer().listen(port, () => {
    console.log(`SupportDesk running at http://localhost:${port}`);
  });
}

module.exports = {
  createServer,
  listTickets,
  findTicketById
};
