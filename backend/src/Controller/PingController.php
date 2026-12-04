<?php

namespace App\Controller;

use Symfony\Component\HttpFoundation\JsonResponse;

final class PingController
{
    public function index(): JsonResponse
    {
        return new JsonResponse(['message' => 'Symfony API dziala!']);
    }
}
