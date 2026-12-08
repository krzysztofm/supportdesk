import { useState } from 'react';
import { useTickets } from '../hooks/useTickets';
import TicketItem from './TicketItem';
import TicketForm from './TicketForm';
import type { TicketStatus } from '../types/Ticket';

type Props = { token: string; isAdmin: boolean; onUnauthorized: (token: string) => void };

const statusLabels: Record<TicketStatus, string> = {
  open: 'Otwarte',
  in_progress: 'W realizacji',
  closed: 'Zamknięte',
};

export default function TicketList({ token, isAdmin, onUnauthorized }: Props) {
  const { tickets, loading, saving, updatingId, error, addTicket, changeStatus, editTicket } = useTickets(token, onUnauthorized);
  const [title, setTitle] = useState('');
  const [filter, setFilter] = useState<TicketStatus | 'all'>('all');
  const busy = loading || saving || updatingId !== null;
  const visibleTickets = filter === 'all' ? tickets : tickets.filter(ticket => ticket.status === filter);

  async function handleAdd() {
    if (await addTicket(title)) {
      setTitle('');
      setFilter('all');
    }
  }

  return (
    <section className="page-section">
      <div className="page-heading">
        <p className="eyebrow">Zgłoszenia</p>
        <h1>{isAdmin ? 'Wszystkie zgłoszenia' : 'Moje zgłoszenia'}</h1>
        <p>{isAdmin ? 'Przeglądaj zgłoszenia i zarządzaj ich realizacją.' : 'Dodawaj zgłoszenia i śledź postęp ich obsługi.'}</p>
      </div>
      <div className="stats-grid" aria-label="Podsumowanie zgłoszeń">
        {(['open', 'in_progress', 'closed'] as const).map(status => (
          <div className={`stat-card stat-${status}`} key={status}>
            <span>{statusLabels[status]}</span>
            <strong>{loading ? '—' : tickets.filter(ticket => ticket.status === status).length}</strong>
          </div>
        ))}
      </div>
      <div className="panel create-panel">
        <h2>Nowe zgłoszenie</h2>
        <TicketForm title={title} onTitleChange={setTitle} saving={saving} disabled={busy} onAdd={() => void handleAdd()} />
      </div>
      {error && <p className="message message-error" role="alert">{error}</p>}
      <div className="panel table-panel">
        <div className="panel-toolbar">
          <div><h2>Lista zgłoszeń</h2><p>{loading ? 'Ładowanie…' : `${visibleTickets.length} z ${tickets.length} zgłoszeń`}</p></div>
          <div className="filter-field">
            <label htmlFor="ticket-filter">Status</label>
            <select id="ticket-filter" value={filter} onChange={event => {
              const value = event.target.value;
              if (value === 'all' || value === 'open' || value === 'in_progress' || value === 'closed') setFilter(value);
            }}>
              <option value="all">Wszystkie</option>
              {(['open', 'in_progress', 'closed'] as const).map(status => <option key={status} value={status}>{statusLabels[status]}</option>)}
            </select>
          </div>
        </div>
        {loading ? <p className="empty-state" role="status">Ładowanie zgłoszeń…</p> : visibleTickets.length === 0 ? (
          <p className="empty-state">{filter === 'all' ? 'Brak zgłoszeń. Dodaj pierwsze zgłoszenie powyżej.' : 'Brak zgłoszeń o wybranym statusie.'}</p>
        ) : (
          <div className="table-scroll" tabIndex={0} role="region" aria-label="Lista zgłoszeń">
            <table className="data-table">
              <thead><tr><th scope="col">ID</th><th scope="col">Tytuł</th>{isAdmin && <th scope="col">Autor</th>}<th scope="col">Status</th><th scope="col">Akcje</th></tr></thead>
              <tbody>
                {visibleTickets.map(ticket => (
                  <TicketItem key={ticket.id} {...ticket} disabled={busy} isAdmin={isAdmin} onEdit={editTicket} onChangeStatus={(id, status) => void changeStatus(id, status)} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
