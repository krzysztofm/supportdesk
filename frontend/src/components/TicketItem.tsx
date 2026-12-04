
import type { Ticket } from '../types/Ticket';

type TicketItemProps = Ticket & {
  onClose: (id: number) => void;
};

export default function TicketItem({
  id,
  title,
  status,
  onClose,
}: TicketItemProps) {
  return (
    <div>
      <strong>{title}</strong>
      {' — '}{status}

      {status === 'open' && (
        <button onClick={() => onClose(id)}>
          Zamknij
        </button>
      )}
    </div>
  );
}
