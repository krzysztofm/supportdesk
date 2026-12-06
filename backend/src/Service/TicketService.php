<?php

namespace App\Service;

use App\Entity\Ticket;
use App\Entity\TicketStatus;
use App\Repository\TicketRepository;
use Doctrine\ORM\EntityManagerInterface;

final class TicketService
{
    public function __construct(
        private TicketRepository $repository,
        private EntityManagerInterface $em,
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

        return $ticket;
    }

    public function updateTitle(Ticket $ticket, string $title): Ticket
    {
        $ticket->setTitle($title);
        $this->em->flush();

        return $ticket;
    }

    public function changeStatus(Ticket $ticket, TicketStatus $status): Ticket
    {
        $ticket->transitionTo($status);
        $this->em->flush();

        return $ticket;
    }
}
