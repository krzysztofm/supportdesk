<?php

namespace App\Message;

final readonly class FailureProbe
{
    public function __construct(
        public string $id,
    ) {
    }
}
