# Asynchronous ticket events

## Infrastructure

Docker Compose runs RabbitMQ 4.3 with a persistent data volume and the
management UI bound to localhost:15672. The PHP image includes the AMQP
extension. Symfony Messenger uses the AMQP transport via the internal Docker
network and the `supportdesk` virtual host.

The `async` transport publishes to the direct exchange `supportdesk.events`
with the routing key `ticket.event`. The `supportdesk.ticket_events` queue is
bound to this key. Symfony Flex may generate a default `messenger.yaml` when
installing the packages; use the project configuration rather than the
recipe's default synchronous transport.

## Event flow

1. An authenticated API request reaches `TicketController`.
2. `TicketService` persists a new ticket or changes an existing one using Doctrine.
3. After `flush()`, the service dispatches an immutable `TicketEvent` to Messenger.
4. Messenger routes the message to RabbitMQ via the `async` transport.
5. A separate worker receives the message and invokes `TicketEventHandler`.
6. The handler logs metadata; after successful handling, Messenger acknowledges
   the message. Ticket titles are included in the message, but not in the log.

Event types are `ticket.created`, `ticket.title_updated` and
`ticket.status_changed`. No event is published for an unchanged title or status.
The payload includes a random event ID, ticket ID, title, status and UTC timestamp.
It is a snapshot, not a Doctrine entity. Keep the queue private and avoid placing
unnecessary sensitive data in event payloads.

## Local verification

Run from the repository root:

```bash
docker compose exec app php tests/ticket_event.php
docker compose exec app php bin/console debug:messenger
docker compose exec app php bin/console messenger:setup-transports async
```

For a manual queue test, stop the automatic worker with `docker compose stop worker`.
Create a ticket in the authenticated UI, change its title, and change its status.
Inspect the queue:

```bash
docker compose exec rabbitmq rabbitmqctl list_queues -p supportdesk name messages_ready messages_unacknowledged
```

Run the worker in a terminal:

```bash
docker compose exec app php bin/console messenger:consume async -vv --time-limit=60
```

The worker should receive and handle the messages. After the worker finishes,
inspect the queue again. The ready and unacknowledged message counts should
return to zero if processing succeeds. Restore the automatic worker with
`docker compose start worker`.

## Current limitations

Database persistence and RabbitMQ publication are separate operations. If the
broker becomes unavailable after the database flush, the database change can
succeed while publication fails. A transactional outbox with an idempotent
consumer is a possible production improvement. The current handler logs events
only. The dedicated failure transport and continuously running worker are described in
[Retry and failure handling](messenger-reliability.md). An external n8n integration was deferred and is outside the final MVP scope. RabbitMQ's delivery model can redeliver a
message, so future side effects must use the event ID for deduplication.
