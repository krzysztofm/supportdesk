<?php

namespace App\Command;

use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputArgument;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\Console\Question\Question;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

#[AsCommand(name: 'app:create-user', description: 'Create a local SupportDesk user')]
final class CreateUserCommand extends Command
{
    public function __construct(
        private EntityManagerInterface $em,
        private UserPasswordHasherInterface $hasher,
    ) {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this->addArgument('email', InputArgument::REQUIRED)
            ->addOption('admin', null, InputOption::VALUE_NONE, 'Grant ROLE_ADMIN');
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $email = strtolower(trim((string) $input->getArgument('email')));
        if (strlen($email) > 180 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $output->writeln('<error>Invalid email address.</error>');
            return Command::INVALID;
        }
        if ($this->em->getRepository(User::class)->findOneBy(['email' => $email])) {
            $output->writeln('<error>User already exists.</error>');
            return Command::FAILURE;
        }
        if (!$input->isInteractive()) {
            $output->writeln('<error>Run interactively to enter a password securely.</error>');
            return Command::INVALID;
        }
        $question = new Question('Password (12-72 bytes, hidden): ');
        $question->setHidden(true);
        $question->setHiddenFallback(false);
        $password = $this->getHelper('question')->ask($input, $output, $question);
        if (!is_string($password) || strlen($password) < 12 || strlen($password) > 72) {
            $output->writeln('<error>Password must be 12-72 bytes long.</error>');
            return Command::INVALID;
        }
        $question = new Question('Repeat password: ');
        $question->setHidden(true);
        $question->setHiddenFallback(false);
        $confirmation = $this->getHelper('question')->ask($input, $output, $question);
        if ($password !== $confirmation) {
            $output->writeln('<error>Passwords do not match.</error>');
            return Command::INVALID;
        }
        $user = new User($email);
        if ($input->getOption('admin')) {
            $user->grantAdminRole();
        }
        $user->setPassword($this->hasher->hashPassword($user, $password));
        $this->em->persist($user);
        $this->em->flush();
        $output->writeln('<info>User created.</info>');
        return Command::SUCCESS;
    }
}
