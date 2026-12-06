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

## Architecture

React Components → Custom Hook → API Layer → Symfony → MySQL

## Getting Started

Requirements: Docker and Docker Compose.

```bash
cp backend/.env.example backend/.env
docker compose up -d --build
docker compose exec app composer install
docker compose exec app php bin/console doctrine:migrations:migrate --no-interaction
```

## Local Services

- Frontend: http://localhost:5174
- REST API: http://localhost:8081/api/tickets
- API health check: http://localhost:8081/api/ping
- MySQL: localhost:3308

The included credentials are for local development only.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/tickets | List tickets |
| POST | /api/tickets | Create a ticket |
| PATCH | /api/tickets/{id}/close | Close a ticket (legacy endpoint) |
| PATCH | /api/tickets/{id}/status | Change status (`open`, `in_progress`, `closed`) |
| PATCH | /api/tickets/{id} | Update ticket title |

JSON request bodies: `{ "title": "New title" }` for create/edit and
`{ "status": "in_progress" }` for status changes. Invalid input returns
400, missing tickets 404, and disallowed status transitions 409.
A closed ticket must be reopened before starting work again.

## Lightweight backend checks

```bash
docker compose exec app php tests/ticket_input.php
docker compose exec app php tests/ticket_status.php
```

## Roadmap

- Authentication and authorization
- RabbitMQ and Symfony Messenger
- Asynchronous event processing
- Retry and failure handling
- Automated tests
- n8n integration

## Development Status

Work in progress. This repository contains the initial public
version of an existing locally developed project.
