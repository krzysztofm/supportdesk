<?php

require dirname(__DIR__).'/src/Service/UserInput.php';

use App\Service\UserInput;

$input = new UserInput();
$data = $input->parse('{"email":" ADMIN@EXAMPLE.TEST ","role":"ROLE_ADMIN","password":"a-long-password"}');
if ($input->email($data) !== 'admin@example.test' || !$input->isAdmin($data) || $input->password($data) !== 'a-long-password') {
    throw new RuntimeException('Unexpected valid user input');
}
if ($input->optionalPassword($input->parse('{}')) !== null || $input->isAdmin($input->parse('{"role":"ROLE_USER"}'))) {
    throw new RuntimeException('Unexpected optional password or regular role');
}

$invalid = [
    fn () => $input->parse('[]'),
    fn () => $input->parse('{'),
    fn () => $input->email($input->parse('{"email":"bad"}')),
    fn () => $input->email($input->parse('{"email":123}')),
    fn () => $input->isAdmin($input->parse('{"role":"ROLE_SUPER_ADMIN"}')),
    fn () => $input->isAdmin($input->parse('{"role":["ROLE_ADMIN"]}')),
    fn () => $input->password($input->parse('{"password":"short"}')),
    fn () => $input->password((object) ['password' => str_repeat('a', 73)]),
    fn () => $input->password((object) ['password' => str_repeat('a', 12)."\0"]),
    fn () => $input->optionalPassword($input->parse('{"password":null}')),
];
foreach ($invalid as $check) {
    try {
        $check();
    } catch (InvalidArgumentException) {
        continue;
    }
    throw new RuntimeException('Invalid user input accepted');
}

echo "User input tests passed.\n";
