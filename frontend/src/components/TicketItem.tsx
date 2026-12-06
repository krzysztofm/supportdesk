import type { Ticket, TicketStatus } from '../types/Ticket';

type TicketItemProps = Ticket & {
  disabled: boolean;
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

export default function TicketItem({ id, title, status, disabled, onChangeStatus }: TicketItemProps) {
  return (
    <div>
      <strong>{title}</strong>
      {' — '}{status}
      {transitions[status].map(next => (
        <button key={next} type="button" disabled={disabled} onClick={() => onChangeStatus(id, next)}>
          {labels[next]}
        </button>
      ))}
    </div>
  );
}
