<?php

namespace App\Service;

final class UserInput
{
    public function parse(string $body): \stdClass
    {
        try {
            $data = json_decode($body, false, 512, JSON_THROW_ON_ERROR);
        } catch (\JsonException $exception) {
            throw new \InvalidArgumentException('Nieprawidłowy JSON', 0, $exception);
        }

        if (!$data instanceof \stdClass) {
            throw new \InvalidArgumentException('Dane muszą być obiektem JSON');
        }

        return $data;
    }

    public function email(\stdClass $data): string
    {
        $email = is_string($data->email ?? null) ? strtolower(trim($data->email)) : '';

        if (strlen($email) > 180 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new \InvalidArgumentException('Nieprawidłowy adres e-mail');
        }

        return $email;
    }

    public function isAdmin(\stdClass $data): bool
    {
        $role = $data->role ?? null;
        if (!in_array($role, ['ROLE_USER', 'ROLE_ADMIN'], true)) {
            throw new \InvalidArgumentException('Nieprawidłowa rola użytkownika');
        }

        return $role === 'ROLE_ADMIN';
    }

    public function optionalPassword(\stdClass $data): ?string
    {
        return property_exists($data, 'password') ? $this->password($data) : null;
    }

    public function password(\stdClass $data): string
    {
        $password = $data->password ?? null;
        if (!is_string($password) || strlen($password) < 12 || strlen($password) > 72 || str_contains($password, "\0")) {
            throw new \InvalidArgumentException('Hasło musi mieć od 12 do 72 bajtów i nie może zawierać znaku NUL');
        }

        return $password;
    }
}
