import { useState } from 'react';
import type { Ticket, TicketStatus } from '../types/Ticket';

type TicketItemProps = Ticket & {
  disabled: boolean;
  isAdmin: boolean;
  onEdit: (id: number, title: string) => Promise<boolean>;
  onChangeStatus: (id: number, status: TicketStatus) => void;
};

const transitions: Record<TicketStatus, TicketStatus[]> = {
  open: ['in_progress', 'closed'],
  in_progress: ['open', 'closed'],
  closed: ['open'],
};

const labels: Record<TicketStatus, string> = {
  open: 'Otwórz ponownie',
  in_progress: 'Rozpocznij',
  closed: 'Zamknij',
};

export default function TicketItem({ id, title, status, ownerEmail, disabled, isAdmin, onEdit, onChangeStatus }: TicketItemProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const canEdit = isAdmin || status === 'open';

  async function save() {
    if (canEdit && !disabled && draft.trim() && await onEdit(id, draft)) {
      setEditing(false);
    }
  }

  if (editing && canEdit) {
    return (
      <form onSubmit={event => {
        event.preventDefault();
        void save();
      }}>
        <input
          aria-label="Tytuł zgłoszenia"
          value={draft}
          maxLength={255}
          required
          disabled={disabled}
          onChange={event => setDraft(event.target.value)}
        />
        <button type="submit" disabled={disabled || !draft.trim()}>Zapisz</button>
        <button type="button" disabled={disabled} onClick={() => setEditing(false)}>Anuluj</button>
      </form>
    );
  }

  return (
    <div>
      <strong>{title}</strong>
      {' — '}{status}
      {isAdmin && <span> · {ownerEmail ?? 'Bez przypisanego autora'}</span>}
      {canEdit && <button type="button" disabled={disabled} onClick={() => {
        setDraft(title);
        setEditing(true);
      }}>Edytuj</button>}
      {isAdmin && transitions[status].map(next => (
        <button key={next} type="button" disabled={disabled} onClick={() => onChangeStatus(id, next)}>
          {labels[next]}
        </button>
      ))}
    </div>
  );
}
