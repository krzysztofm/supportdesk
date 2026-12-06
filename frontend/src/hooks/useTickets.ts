import { useEffect, useRef, useState } from 'react';
import type { Ticket, TicketStatus } from '../types/Ticket';
import { fetchTickets, createTicket, changeTicketStatus } from '../api/tickets';

export function useTickets() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const mutationPending = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadTickets() {
      try {
        const data = await fetchTickets(controller.signal);
        if (!controller.signal.aborted) setTickets(data);
      } catch {
        if (!controller.signal.aborted) setError('Nie udało się pobrać zgłoszeń');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadTickets();
    return () => controller.abort();
  }, []);

  async function changeStatus(id: number, status: TicketStatus): Promise<boolean> {
    if (loading || mutationPending.current) return false;
    mutationPending.current = true;
    setUpdatingId(id);
    setError('');

    try {
      const updated = await changeTicketStatus(id, status);
      setTickets(prev => prev.map(ticket => ticket.id === id ? updated : ticket));
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Nie udało się zmienić statusu');
      return false;
    } finally {
      mutationPending.current = false;
      setUpdatingId(null);
    }
  }

  async function addTicket(title: string): Promise<boolean> {
    if (loading || mutationPending.current || !title.trim()) return false;
    mutationPending.current = true;
    setSaving(true);
    setError('');

    try {
      const ticket = await createTicket(title.trim());
      setTickets(prev => [ticket, ...prev]);
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Nie udało się zapisać zgłoszenia');
      return false;
    } finally {
      mutationPending.current = false;
      setSaving(false);
    }
  }

  return { tickets, loading, saving, updatingId, error, addTicket, changeStatus };
}
