# SupportDesk

A full-stack help desk application for managing support tickets.

Development started in October 2026. The project is currently
under active development.

## Technology Stack

- PHP 8.4 / Symfony 7.4
- React / TypeScript / Vite
- MySQL 8.4 / Doctrine ORM
- REST API
- Docker Compose / Nginx

## Current Features

- List, create, edit, start, close and reopen support tickets
- Persistent storage with MySQL
- Doctrine database migrations
- Reusable React components
- Custom useTickets hook
- Dedicated API communication layer
- Loading, saving and error states
- Request cancellation using AbortController
- Client- and server-side input validation
- Explicit ticket lifecycle transition rules
- JWT authentication and password hashing using Symfony Security
- Role-based access (`ROLE_USER`, `ROLE_ADMIN`) and admin-only user management (list, create, change role and password)
- React login, logout and session expiry handling

## Architecture

React Components → Custom Hook → API Layer → Symfony → MySQL

## Getting Started

Requirements: Docker and Docker Compose.

```bash
cp backend/.env.example backend/.env
docker compose up -d --build
docker compose exec app composer install
docker compose exec app php bin/console doctrine:migrations:migrate --no-interaction
docker compose exec app php bin/console lexik:jwt:generate-keypair --skip-if-exists
docker compose exec app sh -c "chmod 755 config/jwt && chown www-data:www-data config/jwt/private.pem && chmod 600 config/jwt/private.pem && chmod 644 config/jwt/public.pem"
docker compose exec app php bin/console app:create-user user@example.test
docker compose exec app php bin/console app:create-user admin@example.test --admin
```

The commands prompt for passwords interactively. Use unique local passwords;
never commit private keys, tokens or passwords.

## Demo data (local development only)

After migrations, populate a local database with nine example tickets across
three accounts (`admin@example.test`, `user@example.test`, `anna@example.test`):

```bash
docker compose exec app php bin/console app:seed-demo
```

Missing accounts are created with interactively entered passwords. Existing
accounts retain their passwords and roles; unexpected roles cause the command
to abort. Re-running the command skips tickets with the same owner and title.
Fixtures are inserted directly without dispatching ticket events.

To prepare a clean local demonstration database after testing:

```bash
docker compose exec app php bin/console app:seed-demo --reset
```

**Warning:** after explicit interactive confirmation, `--reset` deletes ALL
existing tickets and generated `admin-test-<hex>@example.test` accounts before
seeding. Other user accounts are preserved. Use only on disposable local data;
back up anything you need first. The command is available only in the dev
environment and is never executed automatically at startup.

## Local Services

- Frontend: http://localhost:5174
- REST API: http://localhost:8081/api/tickets
- API health check: http://localhost:8081/api/ping
- MySQL: localhost:3308

The included credentials are for local development only.

### Service startup and troubleshooting

Docker Compose waits for PHP-FPM to accept connections before starting Nginx.
Nginx resolves the `app` service through Docker DNS at request time, so it can
recover when the PHP container starts later or is recreated. A request may
still return 502 while PHP-FPM is unavailable.

```bash
docker compose up -d
docker compose ps
curl -fsS http://localhost:8081/api/ping
```

If the API remains unavailable, inspect the service logs:

```bash
docker compose logs --tail=50 app nginx
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/login | Authenticate with email and password; return JWT |
| GET | /api/me | Current user and roles |
| GET | /api/admin/users | List users (admin only) |
| POST | /api/admin/users | Create a user (admin only) |
| PATCH | /api/admin/users/{id} | Change role or password (admin only) |
| GET | /api/tickets | List tickets |
| POST | /api/tickets | Create a ticket |
| PATCH | /api/tickets/{id}/close | Close a ticket (legacy endpoint) |
| PATCH | /api/tickets/{id}/status | Change status (`open`, `in_progress`, `closed`) |
| PATCH | /api/tickets/{id} | Update ticket title |

Only `/api/login` and `/api/ping` are public. Use the `Authorization: Bearer <token>`
header for all protected endpoints. Missing/invalid credentials return 401;
insufficient roles return 403. Users can list their own tickets and edit their own open tickets. Administrators
can see all tickets, edit them and change their status. Existing tickets without
an owner remain visible to administrators only. Cross-owner edits return 404;
status changes by regular users and edits of their non-open tickets return 403.

User creation requires `email`, `role` (`ROLE_USER` or `ROLE_ADMIN`) and
`password` (12–72 bytes). Updates require `role` and accept an optional new
`password`. Email is immutable because it is the authentication identifier.
Admins cannot demote their own account. Duplicate emails return 409. Passwords
are hashed and never returned.

JSON request bodies: `{ "title": "New title" }` for create/edit and
`{ "status": "in_progress" }` for status changes. Invalid input returns
400, missing tickets 404, and disallowed status transitions 409.
A closed ticket must be reopened before starting work again.

## Lightweight backend checks

```bash
docker compose exec app php tests/ticket_input.php
docker compose exec app php tests/ticket_status.php
docker compose exec app php tests/user.php
docker compose exec app php tests/user_input.php
```

To verify access control against a running local instance (requires existing demo
user and admin accounts; creates two test tickets):

```bash
python3 backend/tests/ticket_access.py
```

Admin management API checks (creates one uniquely named test account):

```bash
python3 -B backend/tests/admin_users.py
```

## Roadmap

- RabbitMQ and Symfony Messenger
- Asynchronous event processing
- Retry and failure handling
- Automated tests
- n8n integration

## Development Status

Work in progress. Access tokens expire after one hour and are stored only in
React memory; refreshing the page requires login again. Logout discards the
client token, but does not revoke a previously issued token. Before production,
use HTTPS, add login rate limiting, token revocation/refresh as needed, and
review access policies and secret management.
