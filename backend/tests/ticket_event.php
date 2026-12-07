<?php

require_once __DIR__.'/../src/Entity/TicketStatus.php';
require_once __DIR__.'/../src/Entity/Ticket.php';
require_once __DIR__.'/../src/Message/TicketEvent.php';

use App\Entity\Ticket;
use App\Entity\TicketStatus;
use App\Message\TicketEvent;

$ticket = new Ticket();
$ticket->setTitle('Printer issue');

try {
    TicketEvent::fromTicket(TicketEvent::CREATED, $ticket);
    throw new RuntimeException('An event was created without a ticket ID.');
} catch (LogicException $exception) {
    // Expected: the ticket has not been persisted yet.
}

// Simulate the identifier assigned by Doctrine after flush().
(new ReflectionProperty(Ticket::class, 'id'))->setValue($ticket, 42);
$created = TicketEvent::fromTicket(TicketEvent::CREATED, $ticket);

$ticket->setTitle('Printer repaired');
$ticket->transitionTo(TicketStatus::InProgress);
$updated = TicketEvent::fromTicket(TicketEvent::STATUS_CHANGED, $ticket);

if (
    $created->ticketId !== 42
    || $created->type !== TicketEvent::CREATED
    || $created->title !== 'Printer issue'
    || $created->status !== 'open'
    || $updated->status !== 'in_progress'
    || $updated->title !== 'Printer repaired'
    || $created->eventId === $updated->eventId
    || strlen($created->eventId) !== 32
    || (new DateTimeImmutable($created->occurredAt))->getOffset() !== 0
) {
    throw new RuntimeException('Unexpected event payload.');
}

$restored = unserialize(serialize($created), ['allowed_classes' => [TicketEvent::class]]);

if ($restored != $created) {
    throw new RuntimeException('Event serialization failed.');
}

echo "Ticket event tests passed.\n";
