<?php

namespace App\MessageHandler;

use App\Message\FailureProbe;
use Symfony\Component\DependencyInjection\Attribute\When;
use Symfony\Component\Messenger\Attribute\AsMessageHandler;

#[When(env: 'dev')]
#[AsMessageHandler]
final class FailureProbeHandler
{
    public function __invoke(FailureProbe $probe): void
    {
        throw new \RuntimeException(sprintf('Intentional failure probe: %s', $probe->id));
    }
}
