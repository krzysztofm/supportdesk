import type { Ticket, TicketStatus } from '../types/Ticket';

async function readResponse<T>(response: Response, fallback: string): Promise<T> {
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(typeof body?.error === 'string' ? body.error : fallback);
  }
  return response.json();
}

export async function fetchTickets(signal?: AbortSignal): Promise<Ticket[]> {
  const response = await fetch('/api/tickets', { signal });
  return readResponse<Ticket[]>(response, 'Błąd pobierania zgłoszeń');
}

export async function createTicket(title: string): Promise<Ticket> {
  const response = await fetch('/api/tickets', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  });
  return readResponse<Ticket>(response, 'Błąd zapisu zgłoszenia');
}

export async function changeTicketStatus(id: number, status: TicketStatus): Promise<Ticket> {
  const response = await fetch(`/api/tickets/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  return readResponse<Ticket>(response, 'Błąd zmiany statusu zgłoszenia');
}

export async function updateTicket(id: number, title: string): Promise<Ticket> {
  const response = await fetch(`/api/tickets/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  });
  return readResponse<Ticket>(response, 'Błąd edycji zgłoszenia');
}
