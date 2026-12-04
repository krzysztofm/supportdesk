
import type { Ticket } from '../types/Ticket';

export async function fetchTickets(
  signal?: AbortSignal
): Promise<Ticket[]> {
  const response = await fetch('/api/tickets', { signal });

  if (!response.ok) {
    throw new Error('Błąd pobierania zgłoszeń');
  }

  return response.json();
}

export async function createTicket(
  title: string
): Promise<Ticket> {
  const response = await fetch('/api/tickets', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  });

  if (!response.ok) {
    throw new Error('Błąd zapisu zgłoszenia');
  }

  return response.json();
}

export async function closeTicket(
  id: number
): Promise<Ticket> {
  const response = await fetch(`/api/tickets/${id}/close`, {
    method: 'PATCH',
  });

  if (!response.ok) {
    throw new Error('Błąd zamykania zgłoszenia');
  }

  return response.json();
}
