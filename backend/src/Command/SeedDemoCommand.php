<?php

namespace App\Command;

use App\Entity\Ticket;
use App\Entity\TicketStatus;
use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\Console\Question\ConfirmationQuestion;
use Symfony\Component\Console\Question\Question;
use Symfony\Component\DependencyInjection\Attribute\When;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

#[When(env: 'dev')]
#[AsCommand(name: 'app:seed-demo', description: 'Prepare local SupportDesk demonstration data')]
final class SeedDemoCommand extends Command
{
    private const ACCOUNTS = [
        'admin@example.test' => true,
        'user@example.test' => false,
        'anna@example.test' => false,
    ];

    private const TICKETS = [
        'user@example.test' => [
            ['Brak dostępu do firmowej poczty', TicketStatus::Open],
            ['Nie działa połączenie VPN', TicketStatus::InProgress],
            ['Konfiguracja drukarki sieciowej', TicketStatus::Closed],
            ['Prośba o dostęp do folderu projektowego', TicketStatus::Open],
        ],
        'anna@example.test' => [
            ['Problem z synchronizacją kalendarza', TicketStatus::Open],
            ['Aktualizacja oprogramowania księgowego', TicketStatus::InProgress],
            ['Konfiguracja nowego stanowiska pracy', TicketStatus::Closed],
        ],
        'admin@example.test' => [
            ['Przegląd uprawnień do zasobów firmowych', TicketStatus::InProgress],
            ['Weryfikacja kopii zapasowej', TicketStatus::Closed],
        ],
    ];

    public function __construct(
        private readonly EntityManagerInterface $em,
        private readonly UserPasswordHasherInterface $hasher,
    ) {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this->addOption(
            'reset',
            null,
            InputOption::VALUE_NONE,
            'Delete all local tickets and generated admin API test accounts before seeding',
        );
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $reset = (bool) $input->getOption('reset');
        $helper = $this->getHelper('question');

        if ($reset) {
            $question = new ConfirmationQuestion(
                'Delete ALL local tickets and generated admin-test accounts? [y/N] ',
                false,
            );

            if (!$input->isInteractive() || !$helper->ask($input, $output, $question)) {
                $output->writeln('Reset cancelled. No data changed.');
                return Command::SUCCESS;
            }
        }

        $users = [];
        $newUsers = [];
        $repository = $this->em->getRepository(User::class);

        foreach (self::ACCOUNTS as $email => $admin) {
            $user = $repository->findOneBy(['email' => $email]);

            if ($user !== null) {
                if (in_array('ROLE_ADMIN', $user->getRoles(), true) !== $admin) {
                    $output->writeln(sprintf('<error>Unexpected role for %s. No data changed.</error>', $email));
                    return Command::FAILURE;
                }
            } else {
                if (!$input->isInteractive()) {
                    $output->writeln('<error>Run interactively to create missing demo accounts.</error>');
                    return Command::INVALID;
                }

                $password = $helper->ask($input, $output, $this->passwordQuestion(
                    sprintf('Password for %s (12-72 bytes, hidden): ', $email),
                ));

                if (!is_string($password) || strlen($password) < 12 || strlen($password) > 72) {
                    $output->writeln('<error>Password must be 12-72 bytes long. No data changed.</error>');
                    return Command::INVALID;
                }

                $confirmation = $helper->ask($input, $output, $this->passwordQuestion('Repeat password: '));

                if ($password !== $confirmation) {
                    $output->writeln('<error>Passwords do not match. No data changed.</error>');
                    return Command::INVALID;
                }

                $user = new User($email);
                $user->setAdmin($admin);
                $user->setPassword($this->hasher->hashPassword($user, $password));
                $newUsers[] = $user;
                unset($password, $confirmation);
            }

            $users[$email] = $user;
        }

        [$created, $deletedTickets, $deletedUsers] = $this->em->wrapInTransaction(
            function (EntityManagerInterface $em) use ($reset, $users, $newUsers): array {
                $deletedTickets = 0;
                $deletedUsers = 0;

                if ($reset) {
                    $deletedTickets = $em->createQuery('DELETE FROM App\\Entity\\Ticket t')->execute();

                    foreach ($em->getRepository(User::class)->findAll() as $user) {
                        if (preg_match('/^admin-test-[a-f0-9]{12}@example\\.test$/D', $user->getEmail()) === 1) {
                            $em->remove($user);
                            ++$deletedUsers;
                        }
                    }
                }

                foreach ($newUsers as $user) {
                    $em->persist($user);
                }

                $em->flush();
                $repository = $em->getRepository(Ticket::class);
                $created = 0;

                foreach (self::TICKETS as $email => $entries) {
                    $owner = $users[$email];

                    foreach ($entries as [$title, $status]) {
                        if ($repository->findOneBy(['owner' => $owner, 'title' => $title]) !== null) {
                            continue;
                        }

                        $ticket = new Ticket();
                        $ticket->assignOwner($owner)->setTitle($title)->transitionTo($status);
                        $em->persist($ticket);
                        ++$created;
                    }
                }

                return [$created, $deletedTickets, $deletedUsers];
            },
        );

        $output->writeln(sprintf(
            '<info>Demo ready. Created accounts: %d; created tickets: %d; deleted tickets: %d; deleted test accounts: %d.</info>',
            count($newUsers),
            $created,
            $deletedTickets,
            $deletedUsers,
        ));

        return Command::SUCCESS;
    }

    private function passwordQuestion(string $prompt): Question
    {
        $question = new Question($prompt);
        $question->setHidden(true);
        $question->setHiddenFallback(false);

        return $question;
    }
}
