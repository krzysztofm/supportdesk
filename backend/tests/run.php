<?php

$tests = [
    'ticket_input.php',
    'ticket_status.php',
    'ticket_event.php',
    'user.php',
    'user_input.php',
];

foreach ($tests as $test) {
    $command = escapeshellarg(PHP_BINARY).' '.escapeshellarg(__DIR__.'/'.$test);
    passthru($command, $exitCode);

    if ($exitCode !== 0) {
        fwrite(STDERR, sprintf("Test failed: %s\n", $test));
        exit($exitCode);
    }
}

echo "All backend checks passed.\n";
