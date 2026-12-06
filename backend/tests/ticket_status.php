<?php

require_once __DIR__.'/../src/Entity/TicketStatus.php';
require_once __DIR__.'/../src/Entity/Ticket.php';
require_once __DIR__.'/../src/Service/TicketInput.php';

use App\Entity\Ticket;
use App\Entity\TicketStatus;
use App\Service\TicketInput;

$allowed = [
    'open' => ['open', 'in_progress', 'closed'],
    'in_progress' => ['open', 'in_progress', 'closed'],
    'closed' => ['open', 'closed'],
];
foreach (TicketStatus::cases() as $from) {
    foreach (TicketStatus::cases() as $to) {
        $ticket = new Ticket();
        $ticket->transitionTo($from);
        $expected = in_array($to->value, $allowed[$from->value], true);
        try {
            $ticket->transitionTo($to);
            if (!$expected || $ticket->getStatus() !== $to) {
                throw new RuntimeException('Unexpected successful transition');
            }
        } catch (DomainException $exception) {
            if ($expected || $ticket->getStatus() !== $from) {
                throw new RuntimeException('Unexpected failed transition', 0, $exception);
            }
        }
    }
}
$input = new TicketInput();
foreach (TicketStatus::cases() as $status) {
    if ($input->status((object) ['status' => $status->value]) !== $status) {
        throw new RuntimeException('Valid status rejected');
    }
}
foreach ([null, 123, 'unknown', []] as $invalid) {
    try {
        $input->status((object) ['status' => $invalid]);
        throw new RuntimeException('Invalid status accepted');
    } catch (InvalidArgumentException) {
        // Expected validation failure.
    }
}
echo "Ticket status tests passed.\n";
