<?php

require dirname(__DIR__).'/vendor/autoload.php';

use App\Entity\User;

$user = new User(' ADMIN@EXAMPLE.TEST ');
if ($user->getUserIdentifier() !== 'admin@example.test' || $user->getRoles() !== ['ROLE_USER']) {
    throw new RuntimeException('Unexpected user identifier or default roles');
}
$user->grantAdminRole();
if ($user->getRoles() !== ['ROLE_ADMIN', 'ROLE_USER']) {
    throw new RuntimeException('Unexpected admin roles');
}
$user->setAdmin(false);
if ($user->getRoles() !== ['ROLE_USER']) {
    throw new RuntimeException('Unexpected roles after admin demotion');
}
echo "User tests passed.\n";
