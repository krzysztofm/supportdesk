<?php

namespace App\MessageHandler;

use App\Message\TicketEvent;
use Psr\Log\LoggerInterface;
use Symfony\Component\Messenger\Attribute\AsMessageHandler;

#[AsMessageHandler]
final class TicketEventHandler
{
    public function __construct(
        private LoggerInterface $logger,
    ) {
    }

    public function __invoke(TicketEvent $event): void
    {
        $this->logger->info('Ticket event processed.', [
            'event_id' => $event->eventId,
            'event_type' => $event->type,
            'ticket_id' => $event->ticketId,
            'status' => $event->status,
            'occurred_at' => $event->occurredAt,
        ]);
    }
}
