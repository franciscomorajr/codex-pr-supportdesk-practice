const state = {
  tickets: [],
  selectedTicketId: null,
  status: 'all',
  assignee: 'all',
  q: ''
};

const elements = {
  list: document.querySelector('#ticket-list'),
  detail: document.querySelector('#ticket-detail'),
  count: document.querySelector('#ticket-count'),
  status: document.querySelector('#status-filter'),
  assignee: document.querySelector('#assignee-filter'),
  search: document.querySelector('#search-input'),
  refresh: document.querySelector('#refresh-button')
};

function titleCase(value) {
  return String(value || '')
    .split(' ')
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function buildTicketsUrl() {
  const params = new URLSearchParams();

  if (state.status && state.status !== 'all') {
    params.set('status', state.status);
  }

  if (state.assignee && state.assignee !== 'all') {
    params.set('assignee', state.assignee);
  }

  if (state.q.trim()) {
    params.set('q', state.q.trim());
  }

  return `/api/tickets${params.toString() ? `?${params}` : ''}`;
}

async function fetchTickets() {
  elements.list.innerHTML = '<div class="empty-state">Loading tickets...</div>';

  const response = await fetch(buildTicketsUrl());
  if (!response.ok) {
    throw new Error('Failed to load tickets');
  }

  const data = await response.json();
  state.tickets = data.tickets;
  elements.count.textContent = data.count;
  renderTickets();
  renderSelectedTicket();
}

function renderTickets() {
  if (state.tickets.length === 0) {
    elements.list.innerHTML = '<div class="empty-state">No tickets match these filters.</div>';
    return;
  }

  elements.list.innerHTML = state.tickets.map(ticket => `
    <button class="ticket-card ${ticket.id === state.selectedTicketId ? 'selected' : ''}" data-ticket-id="${ticket.id}">
      <span class="ticket-id">#${ticket.id}</span>
      <strong>${ticket.subject}</strong>
      <span>${ticket.customer}</span>
      <div class="badges">
        <span class="badge status">${titleCase(ticket.status)}</span>
        <span class="badge priority">${titleCase(ticket.priority)}</span>
        <span class="badge assignee">${ticket.assignee || 'Unassigned'}</span>
      </div>
    </button>
  `).join('');
}

async function getTicket(id) {
  const response = await fetch(`/api/tickets/${id}`);
  if (!response.ok) {
    throw new Error('Failed to load ticket detail');
  }
  const data = await response.json();
  return data.ticket;
}

async function updateStatus(id, status) {
  const response = await fetch(`/api/tickets/${id}/status`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ status })
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || 'Failed to update status');
  }

  return response.json();
}

async function updateAssignee(id, assignee) {
  const nextAssignee = assignee === 'unassigned' ? null : assignee;
  const response = await fetch(`/api/tickets/${id}/assignee`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ assignee: nextAssignee })
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || 'Failed to update assignee');
  }

  return response.json();
}

async function renderSelectedTicket() {
  if (!state.selectedTicketId) {
    elements.detail.innerHTML = 'Select a ticket to view details.';
    return;
  }

  try {
    const ticket = await getTicket(state.selectedTicketId);
    elements.detail.innerHTML = `
      <article class="ticket-detail-card">
        <p class="ticket-id">#${ticket.id}</p>
        <h3>${ticket.subject}</h3>
        <p><strong>Customer:</strong> ${ticket.customer}</p>
        <p><strong>Email:</strong> ${ticket.email}</p>
        <p><strong>Status:</strong> ${titleCase(ticket.status)}</p>
        <p><strong>Priority:</strong> ${titleCase(ticket.priority)}</p>
        <p><strong>Assignee:</strong> ${ticket.assignee || 'Unassigned'}</p>
        <p><strong>Latest message:</strong> ${ticket.latestMessage}</p>

        <label>
          Change status
          <select id="detail-status">
            <option value="open" ${ticket.status === 'open' ? 'selected' : ''}>Open</option>
            <option value="pending" ${ticket.status === 'pending' ? 'selected' : ''}>Pending</option>
            <option value="resolved" ${ticket.status === 'resolved' ? 'selected' : ''}>Resolved</option>
          </select>
        </label>

        <label>
          Reassign
          <select id="detail-assignee">
            <option value="Avery" ${ticket.assignee === 'Avery' ? 'selected' : ''}>Avery</option>
            <option value="Mina" ${ticket.assignee === 'Mina' ? 'selected' : ''}>Mina</option>
            <option value="Luis" ${ticket.assignee === 'Luis' ? 'selected' : ''}>Luis</option>
            <option value="unassigned" ${!ticket.assignee ? 'selected' : ''}>Unassigned</option>
          </select>
        </label>
      </article>
    `;
  } catch (error) {
    elements.detail.innerHTML = `<div class="error-state">${error.message}</div>`;
  }
}

elements.list.addEventListener('click', event => {
  const card = event.target.closest('[data-ticket-id]');
  if (!card) return;
  state.selectedTicketId = Number(card.dataset.ticketId);
  renderTickets();
  renderSelectedTicket();
});

elements.status.addEventListener('change', event => {
  state.status = event.target.value;
  fetchTickets().catch(error => {
    elements.list.innerHTML = `<div class="error-state">${error.message}</div>`;
  });
});

elements.assignee.addEventListener('change', event => {
  state.assignee = event.target.value;
  fetchTickets().catch(error => {
    elements.list.innerHTML = `<div class="error-state">${error.message}</div>`;
  });
});

elements.search.addEventListener('input', event => {
  state.q = event.target.value;
  fetchTickets().catch(error => {
    elements.list.innerHTML = `<div class="error-state">${error.message}</div>`;
  });
});

elements.refresh.addEventListener('click', () => {
  fetchTickets().catch(error => {
    elements.list.innerHTML = `<div class="error-state">${error.message}</div>`;
  });
});

elements.detail.addEventListener('change', async event => {
  if (!state.selectedTicketId) return;

  try {
    if (event.target.id === 'detail-status') {
      await updateStatus(state.selectedTicketId, event.target.value);
    } else if (event.target.id === 'detail-assignee') {
      await updateAssignee(state.selectedTicketId, event.target.value);
    } else {
      return;
    }

    await fetchTickets();
  } catch (error) {
    elements.detail.insertAdjacentHTML('beforeend', `<div class="error-state">${error.message}</div>`);
  }
});

fetchTickets().catch(error => {
  elements.list.innerHTML = `<div class="error-state">${error.message}</div>`;
});
