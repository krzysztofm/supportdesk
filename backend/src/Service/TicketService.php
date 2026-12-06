<?php

namespace App\Service;

use App\Entity\Ticket;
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
        $ticket->setStatus('open');

        $this->em->persist($ticket);
        $this->em->flush();

        return $ticket;
    }

    public function close(Ticket $ticket): Ticket
    {
        $ticket->setStatus('closed');
        $this->em->flush();

        return $ticket;
    }
}
