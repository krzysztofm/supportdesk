<?php

namespace App\Controller;

use App\Entity\User;
use App\Service\UserInput;
use App\Service\UserManagementService;
use Doctrine\DBAL\Exception\UniqueConstraintViolationException;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Security\Http\Attribute\IsGranted;

#[IsGranted('ROLE_ADMIN')]
final class AdminController
{
    #[Route('/api/admin/users', methods: ['GET'])]
    public function users(UserManagementService $service): JsonResponse
    {
        return $this->response(array_map($this->toArray(...), $service->list()));
    }

    #[Route('/api/admin/users', methods: ['POST'])]
    public function create(Request $request, UserManagementService $service, UserInput $input): JsonResponse
    {
        try {
            $data = $input->parse($request->getContent());
            $email = $input->email($data);
            $admin = $input->isAdmin($data);
            $password = $input->password($data);
            $user = $service->create($email, $password, $admin);
        } catch (\InvalidArgumentException $exception) {
            return $this->response(['error' => $exception->getMessage()], 400);
        } catch (UniqueConstraintViolationException) {
            return $this->response(['error' => 'Użytkownik o tym adresie już istnieje'], 409);
        }

        return $this->response($this->toArray($user), 201);
    }

    #[Route('/api/admin/users/{id}', requirements: ['id' => '\d+'], methods: ['PATCH'])]
    public function update(
        int $id,
        Request $request,
        UserManagementService $service,
        UserInput $input,
        #[CurrentUser] User $actor,
    ): JsonResponse {
        $user = $service->find($id);
        if ($user === null) {
            return $this->response(['error' => 'Nie znaleziono użytkownika'], 404);
        }

        try {
            $data = $input->parse($request->getContent());
            if (property_exists($data, 'email')) {
                throw new \InvalidArgumentException('Adres e-mail konta nie może być zmieniony');
            }
            $admin = $input->isAdmin($data);
            $password = $input->optionalPassword($data);
        } catch (\InvalidArgumentException $exception) {
            return $this->response(['error' => $exception->getMessage()], 400);
        }

        if ($actor->getId() === $user->getId() && !$admin) {
            return $this->response(['error' => 'Nie można odebrać sobie roli administratora'], 403);
        }

        $service->update($user, $admin, $password);

        return $this->response($this->toArray($user));
    }

    private function toArray(User $user): array
    {
        return [
            'id' => $user->getId(),
            'email' => $user->getEmail(),
            'roles' => $user->getRoles(),
        ];
    }

    private function response(array $data, int $status = 200): JsonResponse
    {
        return new JsonResponse($data, $status, ['Cache-Control' => 'no-store']);
    }
}
