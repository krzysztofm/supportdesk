<?php

namespace App\Service;

use App\Entity\TicketStatus;

final class TicketInput
{
    public function parseObject(string $body): \stdClass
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

    public function title(\stdClass $data): string
    {
        $title = $data->title ?? null;

        if (!is_string($title) || trim($title) === '') {
            throw new \InvalidArgumentException('Tytuł jest wymagany');
        }

        $title = trim($title);

        // Count Unicode code points, not UTF-8 bytes.
        if (preg_match_all('/./us', $title) > 255) {
            throw new \InvalidArgumentException('Tytuł może mieć maksymalnie 255 znaków');
        }

        return $title;
    }

    public function status(\stdClass $data): TicketStatus
    {
        $value = $data->status ?? null;
        $status = is_string($value) ? TicketStatus::tryFrom($value) : null;

        if ($status === null) {
            throw new \InvalidArgumentException('Nieprawidłowy status zgłoszenia');
        }

        return $status;
    }
}
