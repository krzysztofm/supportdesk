# Messenger retry and failure handling

## Worker lifecycle

The `worker` Compose service shares the PHP build, environment variables, code
mount and healthy database/broker dependencies with `app`. It runs
`messenger:consume async` rather than PHP-FPM. It is restarted by Docker unless
explicitly stopped, and recycles after one hour or when its memory limit is
reached. PHP PCNTL enables Messenger to handle termination signals gracefully;
the Compose stop grace period is 30 seconds. Restart workers after code or
configuration changes to avoid stale service definitions.

## Retry and final failure

The `async` transport performs up to three retries after the initial handling
attempt. The configured delays are 1, 2 and 4 seconds (no jitter, for a
predictable local demonstration). Messenger's AMQP transport implements delays
using temporary queues with expiration and broker dead-letter routing. The
actual processing time can exceed the nominal delays.

After retries are exhausted, Messenger forwards the failed envelope to the
`failed` transport. It uses a separate direct exchange `supportdesk.failed`,
routing key `ticket.failed`, and queue `supportdesk.failed_ticket_events`.
This is the application's dead-letter/failure queue; the final move is performed
by Messenger rather than a broker policy on the main queue. Normal workers
consume only `async`, not `failed`, so permanent failures do not loop forever.

A successful handler returns normally and Messenger acknowledges the message.
When an attempt fails, Messenger sends a retry or failure envelope and rejects
the original delivery. At-least-once delivery means handlers must tolerate
redelivery. This is not an exactly-once or transactional-outbox guarantee.

## Local verification

Run from the repository root:

```bash
docker compose config --quiet
docker compose up -d --build
docker compose exec app php bin/console messenger:setup-transports
docker compose exec worker php -m | grep -E '^(amqp|pcntl)$'
docker compose ps
docker compose logs --tail=30 worker
```

Create a real ticket in the UI and check worker logs for successful handling.
There should be no need to run an additional manual consumer.

For the failure test, the dev-only command sends a synthetic `FailureProbe`
message through the real `async` queue. Its separate handler always throws a
regular exception. No ticket record is modified and no HTTP test endpoint is
exposed.

```bash
docker compose exec app php bin/console app:messenger:failure-probe
docker compose logs -f --tail=30 worker
```

Look for three retry attempts and the final transfer to the failed transport.
Use Ctrl+C to exit the log follower; the container continues running.

```bash
docker compose exec rabbitmq rabbitmqctl list_queues -p supportdesk name messages_ready messages_unacknowledged
```

Expect the failure queue count to increase by one, and the main queue to return
to zero when no other messages are being published. The test message is retained
intentionally as evidence of the failure path. Inspect it using RabbitMQ's local
management UI. Do not purge a queue that may contain actual failed ticket events.
For AMQP, do not assume the same per-message browsing/replay capabilities as a
Doctrine failure transport; any replay should be controlled and idempotent.
The diagnostic probe always fails and should not be replayed as a real event.

## Limitations

The handler currently logs ticket events; external integration (including n8n)
is outside the final MVP scope. Database changes and event publishing still have a
transactional gap. Monitoring, alerting and a controlled replay strategy are
production follow-ups. For production, use a deployment-managed worker,
credentials outside the repository, and retry jitter to avoid synchronized retries.

Reference: [Symfony 7.4 Messenger documentation](https://symfony.com/doc/7.4/messenger.html).
