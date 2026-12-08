import { useState } from 'react';
import { useTickets } from '../hooks/useTickets';
import TicketItem from './TicketItem';
import TicketForm from './TicketForm';

type Props = { token: string; isAdmin: boolean; onUnauthorized: (token: string) => void };

export default function TicketList({ token, isAdmin, onUnauthorized }: Props) {
  const { tickets, loading, saving, updatingId, error, addTicket, changeStatus, editTicket } = useTickets(token, onUnauthorized);
  const [title, setTitle] = useState('');
  const busy = loading || saving || updatingId !== null;

  async function handleAdd() {
    if (await addTicket(title)) setTitle('');
  }

  return (
    <section>
      <h2>{isAdmin ? 'Wszystkie zgłoszenia' : 'Moje zgłoszenia'}</h2>
      <TicketForm
        title={title}
        onTitleChange={setTitle}
        saving={saving}
        disabled={busy}
        onAdd={() => void handleAdd()}
      />
      {loading && <p>Ładowanie...</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && tickets.length === 0 && <p>Brak zgłoszeń.</p>}
      {tickets.map(ticket => (
        <TicketItem
          key={ticket.id}
          {...ticket}
          disabled={busy}
          isAdmin={isAdmin}
          onEdit={editTicket}
          onChangeStatus={(id, status) => void changeStatus(id, status)}
        />
      ))}
    </section>
  );
}
