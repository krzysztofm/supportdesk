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

const actionLabels: Record<TicketStatus, string> = {
  open: 'Otwórz ponownie',
  in_progress: 'Rozpocznij',
  closed: 'Zamknij',
};

const statusLabels: Record<TicketStatus, string> = {
  open: 'Otwarte',
  in_progress: 'W realizacji',
  closed: 'Zamknięte',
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

  return (
    <tr>
      <td className="id-cell">#{id}</td>
      <td className="title-cell">
        {editing && canEdit ? (
          <form id={`edit-ticket-${id}`} className="inline-edit" onSubmit={event => {
            event.preventDefault();
            void save();
          }}>
            <input aria-label={`Tytuł zgłoszenia #${id}`} value={draft} maxLength={255} required disabled={disabled} onChange={event => setDraft(event.target.value)} />
            <div className="row-actions">
              <button className="button primary small" type="submit" disabled={disabled || !draft.trim()}>Zapisz</button>
              <button className="button small" type="button" disabled={disabled} onClick={() => setEditing(false)}>Anuluj</button>
            </div>
          </form>
        ) : <strong>{title}</strong>}
      </td>
      {isAdmin && <td className="owner-cell">{ownerEmail ?? 'Bez przypisanego autora'}</td>}
      <td><span className={`status-pill status-${status}`}>{statusLabels[status]}</span></td>
      <td>
        {editing && canEdit ? <span className="muted">Edycja</span> : (
          <div className="row-actions">
            {canEdit && <button className="button small" type="button" disabled={disabled} onClick={() => {
              setDraft(title);
              setEditing(true);
            }}>Edytuj</button>}
            {isAdmin && transitions[status].map(next => (
              <button key={next} className="button small" type="button" disabled={disabled} onClick={() => onChangeStatus(id, next)}>{actionLabels[next]}</button>
            ))}
            {!canEdit && <span className="muted">—</span>}
          </div>
        )}
      </td>
    </tr>
  );
}
