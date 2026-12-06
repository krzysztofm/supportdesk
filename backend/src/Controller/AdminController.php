<?php

namespace App\Controller;

use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;

#[IsGranted('ROLE_ADMIN')]
final class AdminController
{
    #[Route('/api/admin/users', methods: ['GET'])]
    public function users(EntityManagerInterface $em): JsonResponse
    {
        $users = $em->getRepository(User::class)->findBy([], ['id' => 'ASC'], 100);

        return new JsonResponse(array_map(static fn (User $user) => [
            'id' => $user->getId(),
            'email' => $user->getEmail(),
            'roles' => $user->getRoles(),
        ], $users), headers: ['Cache-Control' => 'no-store']);
    }
}
