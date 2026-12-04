import { useEffect, useState } from 'react';
import type { Ticket } from '../types/Ticket';
import {
  fetchTickets,
  createTicket,
  closeTicket as closeTicketApi,
} from '../api/tickets';

export function useTickets() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  
  useEffect(() => {
    const controller = new AbortController();

    async function loadTickets() {
      try {
        const data = await fetchTickets(controller.signal);
        setTickets(data);
      } catch {
        if (!controller.signal.aborted) {
          setError('Nie udało się pobrać zgłoszeń');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadTickets();

    return () => controller.abort();
  }, []);


  async function closeTicket(id: number) {
    try {
      const updated = await closeTicketApi(id);

      setTickets(prev =>
        prev.map(ticket =>
          ticket.id === id ? updated : ticket
        )
      );

      setError('');
    } catch {
      setError('Nie udało się zamknąć zgłoszenia');
    }
  }




async function addTicket(title: string): Promise<boolean> {
  if (!title.trim()) return false;

  setSaving(true);

  try {
    const ticket = await createTicket(title.trim());

    setTickets(prev => [ticket, ...prev]);
    setError('');

    return true;
  } catch {
    setError('Nie udało się zapisać zgłoszenia');

    return false;
  } finally {
    setSaving(false);
  }
}



return {
  tickets,
  loading,
  saving,
  error,
  addTicket,
  closeTicket,
};
}
