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

## Tests

With the local Docker environment running, execute the PHP syntax checks,
backend tests, ESLint and production frontend build in one command:

```bash
bash scripts/check.sh
```

To additionally check HTTP authentication, authorization, ticket validation,
status transitions and admin user management against the running API:

```bash
bash scripts/check.sh --api
```

The API tests prompt for the passwords of `user@example.test` and
`admin@example.test` (once per suite). They create two uniquely named tickets
and one test account; they do not delete existing data or change existing
accounts. For a clean disposable demo database, use the explicitly confirmed
`app:seed-demo --reset` command described above after testing.

The backend checks can also run independently after Composer installation:

```bash
cd backend
php tests/run.php
```

### RabbitMQ integration check

After the API tests, inspect successful ticket event handling and the queues:

```bash
docker compose logs --tail=80 worker
docker compose exec rabbitmq rabbitmqctl list_queues -p supportdesk name messages_ready messages_unacknowledged
```

The main queue should drain when no messages are being published. For a
separate intentional retry/failure test, follow
[Messenger retry and failure handling](docs/messenger-reliability.md).
The failure probe leaves one message in the failure queue by design.

## Continuous integration (GitLab CI)

The root `.gitlab-ci.yml` defines two parallel jobs that run automatically on
pushes to GitLab:

- **Backend:** validate Docker Compose, build the existing PHP 8.4 image,
  install locked Composer dependencies, check platform requirements and PHP
  syntax, and execute `backend/tests/run.php`.
- **Frontend:** install locked npm dependencies with `npm ci`, run ESLint,
  type-check and build React. The compiled `frontend/dist/` is retained as
  a pipeline artifact for one week.

The backend job uses Docker-in-Docker with TLS. It requires a Docker-enabled
GitLab runner with privileged service support and a shared `/certs/client`
volume (as on GitLab.com hosted Linux Docker runners). No application secrets
or JWT keys are required for these checks. Composer scripts are skipped because
these isolated tests do not boot the application.

See **Build > Pipelines** in GitLab for job status and logs. A failed command
fails its job. Database-backed API checks and RabbitMQ integration checks are
run separately in the local Docker environment using the instructions above.
This pipeline implements continuous integration only; it does not deploy to a
production server.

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
