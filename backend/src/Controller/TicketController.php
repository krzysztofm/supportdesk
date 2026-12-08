<?php

namespace App\Controller;

use App\Entity\Ticket;
use App\Entity\TicketStatus;
use App\Entity\User;
use App\Service\TicketService;
use App\Service\TicketInput;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Security\Http\Attribute\IsGranted;

final class TicketController
{
    #[Route('/api/tickets', methods: ['GET'])]
    public function index(TicketService $service, #[CurrentUser] User $actor): JsonResponse
    {
        $tickets = $service->list($actor);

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
        #[CurrentUser] User $actor,
    ): JsonResponse {
        try {
            $title = $input->title($input->parseObject($request->getContent()));
        } catch (\InvalidArgumentException $exception) {
            return new JsonResponse(['error' => $exception->getMessage()], 400);
        }

        $ticket = $service->create($title, $actor);

        return new JsonResponse($this->toArray($ticket), 201);
    }

    #[Route('/api/tickets/{id}/close', requirements: ['id' => '\d+'], methods: ['PATCH'])]
    #[IsGranted('ROLE_ADMIN')]
    public function close(
        int $id,
        TicketService $service,
        #[CurrentUser] User $actor,
    ): JsonResponse {
        $ticket = $service->find($id, $actor);

        if (!$ticket) {
            return new JsonResponse(['error' => 'Nie znaleziono'], 404);
        }

        $service->changeStatus($ticket, TicketStatus::Closed);

        return new JsonResponse($this->toArray($ticket));
    }

    #[Route('/api/tickets/{id}/status', requirements: ['id' => '\d+'], methods: ['PATCH'])]
    #[IsGranted('ROLE_ADMIN')]
    public function changeStatus(
        int $id,
        Request $request,
        TicketService $service,
        TicketInput $input,
        #[CurrentUser] User $actor,
    ): JsonResponse {
        $ticket = $service->find($id, $actor);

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
        #[CurrentUser] User $actor,
    ): JsonResponse {
        $ticket = $service->find($id, $actor);

        if (!$ticket) {
            return new JsonResponse(['error' => 'Nie znaleziono'], 404);
        }

        if (!in_array('ROLE_ADMIN', $actor->getRoles(), true) && $ticket->getStatus() !== TicketStatus::Open) {
            return new JsonResponse(['error' => 'Można edytować tylko otwarte zgłoszenia'], 403);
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
            'ownerEmail' => $ticket->getOwner()?->getEmail(),
        ];
    }
}
