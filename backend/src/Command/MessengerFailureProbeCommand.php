<?php

namespace App\Command;

use App\Message\FailureProbe;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\DependencyInjection\Attribute\When;
use Symfony\Component\Messenger\MessageBusInterface;

#[When(env: 'dev')]
#[AsCommand(
    name: 'app:messenger:failure-probe',
    description: 'Dispatch a diagnostic message that intentionally fails in the dev worker.',
)]
final class MessengerFailureProbeCommand extends Command
{
    public function __construct(
        private readonly MessageBusInterface $bus,
    ) {
        parent::__construct();
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $probe = new FailureProbe(bin2hex(random_bytes(16)));
        $this->bus->dispatch($probe);

        $output->writeln(sprintf('Failure probe dispatched: %s', $probe->id));

        return Command::SUCCESS;
    }
}
