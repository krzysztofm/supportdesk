<?php

namespace App\Message;

use App\Entity\Ticket;

final readonly class TicketEvent
{
    public const CREATED = 'ticket.created';
    public const TITLE_UPDATED = 'ticket.title_updated';
    public const STATUS_CHANGED = 'ticket.status_changed';

    public function __construct(
        public string $eventId,
        public string $type,
        public int $ticketId,
        public string $title,
        public string $status,
        public string $occurredAt,
    ) {
    }

    public static function fromTicket(string $type, Ticket $ticket): self
    {
        $id = $ticket->getId();
        $title = $ticket->getTitle();

        if ($id === null || $title === null) {
            throw new \LogicException('A ticket must be persisted before publishing an event.');
        }

        return new self(
            bin2hex(random_bytes(16)),
            $type,
            $id,
            $title,
            $ticket->getStatus()->value,
            (new \DateTimeImmutable('now', new \DateTimeZone('UTC')))->format(DATE_ATOM),
        );
    }
}
