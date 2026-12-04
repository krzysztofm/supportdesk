<?php

namespace App\Controller;

use App\Entity\Ticket;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

final class TicketController
{
    #[Route('/api/tickets', methods: ['GET'])]
    public function index(EntityManagerInterface $em): JsonResponse
    {
        $tickets = $em->getRepository(Ticket::class)
            ->findBy([], ['id' => 'DESC']);

        return new JsonResponse(array_map(
            fn (Ticket $ticket) => $this->toArray($ticket),
            $tickets
        ));
    }

    #[Route('/api/tickets', methods: ['POST'])]
    public function create(
        Request $request,
        EntityManagerInterface $em
    ): JsonResponse {
        $data = json_decode($request->getContent(), true);
        $title = is_array($data) ? ($data['title'] ?? null) : null;

        if (!is_string($title) || trim($title) === '') {
            return new JsonResponse(['error' => 'Tytuł jest wymagany'], 400);
        }

        $ticket = new Ticket();
        $ticket->setTitle(trim($title));
        $ticket->setStatus('open');

        $em->persist($ticket);
        $em->flush();

        return new JsonResponse($this->toArray($ticket), 201);
    }

    #[Route('/api/tickets/{id}/close', methods: ['PATCH'])]
    public function close(
        int $id,
        EntityManagerInterface $em
    ): JsonResponse {
        $ticket = $em->getRepository(Ticket::class)->find($id);

        if (!$ticket) {
            return new JsonResponse(['error' => 'Nie znaleziono'], 404);
        }

        $ticket->setStatus('closed');
        $em->flush();

        return new JsonResponse($this->toArray($ticket));
    }

    private function toArray(Ticket $ticket): array
    {
        return [
            'id' => $ticket->getId(),
            'title' => $ticket->getTitle(),
            'status' => $ticket->getStatus(),
        ];
    }
}
