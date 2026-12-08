<?php

namespace App\Service;

use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

final class UserManagementService
{
    public function __construct(
        private EntityManagerInterface $em,
        private UserPasswordHasherInterface $hasher,
    ) {
    }

    /** @return User[] */
    public function list(): array
    {
        return $this->em->getRepository(User::class)->findBy([], ['id' => 'ASC']);
    }

    public function find(int $id): ?User
    {
        return $this->em->find(User::class, $id);
    }

    public function create(string $email, string $password, bool $admin): User
    {
        $user = new User($email);
        $user->setAdmin($admin);
        $user->setPassword($this->hasher->hashPassword($user, $password));
        $this->em->persist($user);
        $this->em->flush();

        return $user;
    }

    public function update(User $user, bool $admin, ?string $password): void
    {
        if ($password !== null) {
            $user->setPassword($this->hasher->hashPassword($user, $password));
        }
        $user->setAdmin($admin);
        $this->em->flush();
    }
}
