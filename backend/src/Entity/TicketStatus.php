<?php

namespace App\Entity;

enum TicketStatus: string
{
    case Open = 'open';
    case InProgress = 'in_progress';
    case Closed = 'closed';

    public function canTransitionTo(self $next): bool
    {
        return $this === $next || match ($this) {
            self::Open => in_array($next, [self::InProgress, self::Closed], true),
            self::InProgress => in_array($next, [self::Open, self::Closed], true),
            self::Closed => $next === self::Open,
        };
    }
}
