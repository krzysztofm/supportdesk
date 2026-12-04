import { useState } from 'react';
import { useTickets } from '../hooks/useTickets';
import TicketItem from './TicketItem';
import TicketForm from './TicketForm';

export default function TicketList() {

const {
  tickets,
  loading,
  saving,
  error,
  addTicket,
  closeTicket,
} = useTickets();

const [title, setTitle] = useState('');



async function handleAdd() {
  const saved = await addTicket(title);

  if (saved) {
    setTitle('');
  }
}



  return (
    <section>
      <h2>Zgłoszenia</h2>

  

<TicketForm
  title={title}
  onTitleChange={setTitle}
  saving={saving}
  onAdd={() => void handleAdd()}
/>

      {loading && <p>Ładowanie...</p>}
      {error && <p role="alert">{error}</p>}

      {!loading && tickets.length === 0 && (
        <p>Brak zgłoszeń.</p>
      )}

      {tickets.map(ticket => (
        <TicketItem
          key={ticket.id}
          id={ticket.id}
          title={ticket.title}
          status={ticket.status}
          onClose={closeTicket}
        />
      ))}
    </section>
  );
}