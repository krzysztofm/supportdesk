<?php

require_once __DIR__.'/../src/Service/TicketInput.php';

use App\Service\TicketInput;

$input = new TicketInput();
$parseTitle = static fn (string $body): string => $input->title($input->parseObject($body));

foreach (['{', '[]', 'null', '{}', '{"title":null}', '{"title":123}', '{"title":"   "}', json_encode(['title' => str_repeat('ą', 256)])] as $body) {
    try {
        $parseTitle($body);
        throw new RuntimeException('Invalid input accepted: '.$body);
    } catch (InvalidArgumentException) {
        // Expected validation failure.
    }
}

foreach (['  Test  ' => 'Test', str_repeat('ą', 255) => str_repeat('ą', 255)] as $raw => $expected) {
    if ($parseTitle(json_encode(['title' => $raw])) !== $expected) {
        throw new RuntimeException('Valid title was not normalized correctly');
    }
}

echo "Ticket input tests passed.\n";
