<?php

namespace App\Service;

use App\Entity\Ticket;
use App\Entity\TicketStatus;
use App\Message\TicketEvent;
use App\Repository\TicketRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\Messenger\MessageBusInterface;

final class TicketService
{
    public function __construct(
        private TicketRepository $repository,
        private EntityManagerInterface $em,
        private MessageBusInterface $messageBus,
    ) {
    }

    /** @return Ticket[] */
    public function list(): array
    {
        return $this->repository->findBy([], ['id' => 'DESC']);
    }

    public function find(int $id): ?Ticket
    {
        return $this->repository->find($id);
    }

    public function create(string $title): Ticket
    {
        $ticket = new Ticket();
        $ticket->setTitle($title);

        $this->em->persist($ticket);
        $this->em->flush();

        $this->messageBus->dispatch(TicketEvent::fromTicket(TicketEvent::CREATED, $ticket));

        return $ticket;
    }

    public function updateTitle(Ticket $ticket, string $title): Ticket
    {
        if ($ticket->getTitle() === $title) {
            return $ticket;
        }

        $ticket->setTitle($title);
        $this->em->flush();

        $this->messageBus->dispatch(TicketEvent::fromTicket(TicketEvent::TITLE_UPDATED, $ticket));

        return $ticket;
    }

    public function changeStatus(Ticket $ticket, TicketStatus $status): Ticket
    {
        if ($ticket->getStatus() === $status) {
            return $ticket;
        }

        $ticket->transitionTo($status);
        $this->em->flush();

        $this->messageBus->dispatch(TicketEvent::fromTicket(TicketEvent::STATUS_CHANGED, $ticket));

        return $ticket;
    }
}
