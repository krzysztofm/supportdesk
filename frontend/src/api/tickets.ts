import type { Ticket, TicketStatus } from '../types/Ticket';
import { apiRequest } from './http';

export function fetchTickets(token: string, signal?: AbortSignal): Promise<Ticket[]> {
  return apiRequest<Ticket[]>('/api/tickets', { signal }, token);
}

export function createTicket(token: string, title: string): Promise<Ticket> {
  return apiRequest<Ticket>('/api/tickets', {
    method: 'POST', body: JSON.stringify({ title }),
  }, token);
}

export function changeTicketStatus(token: string, id: number, status: TicketStatus): Promise<Ticket> {
  return apiRequest<Ticket>(`/api/tickets/${id}/status`, {
    method: 'PATCH', body: JSON.stringify({ status }),
  }, token);
}

export function updateTicket(token: string, id: number, title: string): Promise<Ticket> {
  return apiRequest<Ticket>(`/api/tickets/${id}`, {
    method: 'PATCH', body: JSON.stringify({ title }),
  }, token);
}
