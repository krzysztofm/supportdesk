<?php

namespace App\Controller;

use App\Entity\Ticket;
use App\Entity\TicketStatus;
use App\Service\TicketService;
use App\Service\TicketInput;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

final class TicketController
{
    #[Route('/api/tickets', methods: ['GET'])]
    public function index(TicketService $service): JsonResponse
    {
        $tickets = $service->list();

        return new JsonResponse(array_map(
            fn (Ticket $ticket) => $this->toArray($ticket),
            $tickets
        ));
    }

    #[Route('/api/tickets', methods: ['POST'])]
    public function create(
        Request $request,
        TicketService $service,
        TicketInput $input,
    ): JsonResponse {
        try {
            $title = $input->title($input->parseObject($request->getContent()));
        } catch (\InvalidArgumentException $exception) {
            return new JsonResponse(['error' => $exception->getMessage()], 400);
        }

        $ticket = $service->create($title);

        return new JsonResponse($this->toArray($ticket), 201);
    }

    #[Route('/api/tickets/{id}/close', methods: ['PATCH'])]
    public function close(
        int $id,
        TicketService $service
    ): JsonResponse {
        $ticket = $service->find($id);

        if (!$ticket) {
            return new JsonResponse(['error' => 'Nie znaleziono'], 404);
        }

        $service->changeStatus($ticket, TicketStatus::Closed);

        return new JsonResponse($this->toArray($ticket));
    }

    #[Route('/api/tickets/{id}/status', requirements: ['id' => '\d+'], methods: ['PATCH'])]
    public function changeStatus(
        int $id,
        Request $request,
        TicketService $service,
        TicketInput $input,
    ): JsonResponse {
        $ticket = $service->find($id);

        if (!$ticket) {
            return new JsonResponse(['error' => 'Nie znaleziono'], 404);
        }

        try {
            $status = $input->status($input->parseObject($request->getContent()));
            $service->changeStatus($ticket, $status);
        } catch (\InvalidArgumentException $exception) {
            return new JsonResponse(['error' => $exception->getMessage()], 400);
        } catch (\DomainException $exception) {
            return new JsonResponse(['error' => $exception->getMessage()], 409);
        }

        return new JsonResponse($this->toArray($ticket));
    }

    #[Route('/api/tickets/{id}', requirements: ['id' => '\d+'], methods: ['PATCH'])]
    public function update(
        int $id,
        Request $request,
        TicketService $service,
        TicketInput $input,
    ): JsonResponse {
        $ticket = $service->find($id);

        if (!$ticket) {
            return new JsonResponse(['error' => 'Nie znaleziono'], 404);
        }

        try {
            $title = $input->title($input->parseObject($request->getContent()));
        } catch (\InvalidArgumentException $exception) {
            return new JsonResponse(['error' => $exception->getMessage()], 400);
        }

        $service->updateTitle($ticket, $title);

        return new JsonResponse($this->toArray($ticket));
    }

    private function toArray(Ticket $ticket): array
    {
        return [
            'id' => $ticket->getId(),
            'title' => $ticket->getTitle(),
            'status' => $ticket->getStatus()->value,
        ];
    }
}
