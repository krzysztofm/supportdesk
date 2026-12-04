#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if ! docker compose version >/dev/null 2>&1; then
  echo 'Docker Compose nie odpowiada. Sprawdz Docker Desktop i integracje z Ubuntu (WSL).'
  exit 1
fi

mkdir -p backend frontend

printf '\n[1/4] Buduje PHP (Symfony)...\n'
docker compose build app

if [[ ! -f backend/composer.json ]]; then
  printf '\n[2/4] Tworze Symfony 7.4...\n'
  docker compose run --rm --no-deps \
    --user "$(id -u):$(id -g)" \
    -e HOME=/tmp -e COMPOSER_HOME=/tmp/composer \
    app composer create-project 'symfony/skeleton:7.4.*' . --no-interaction
else
  printf '\n[2/4] Symfony juz istnieje, pomijam tworzenie.\n'
fi

mkdir -p backend/src/Controller backend/config/routes
if [[ ! -f backend/src/Controller/PingController.php ]]; then
  cat > backend/src/Controller/PingController.php <<'PHP'
<?php

namespace App\Controller;

use Symfony\Component\HttpFoundation\JsonResponse;

final class PingController
{
    public function index(): JsonResponse
    {
        return new JsonResponse(['message' => 'Symfony API dziala!']);
    }
}
PHP
fi
if [[ ! -f backend/config/routes/ping.yaml ]]; then
  cat > backend/config/routes/ping.yaml <<'YAML'
api_ping:
  path: /api/ping
  controller: App\Controller\PingController::index
  methods: [GET]
YAML
fi

if [[ ! -f frontend/package.json ]]; then
  printf '\n[3/4] Tworze React + TypeScript (Vite)...\n'
  docker compose run --rm --no-deps \
    --user "$(id -u):$(id -g)" \
    -e HOME=/tmp -e npm_config_cache=/tmp/npm-cache \
    frontend npm create --yes vite@latest . -- --template react-ts
else
  printf '\n[3/4] React juz istnieje, pomijam tworzenie.\n'
fi

if [[ ! -f frontend/src/.supportdesk-init ]]; then
  cat > frontend/vite.config.ts <<'TS'
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    hmr: { clientPort: 5174 },
    proxy: {
      '/api': { target: 'http://nginx', changeOrigin: true },
    },
  },
});
TS

  cat > frontend/src/App.tsx <<'TS'
import { useEffect, useState } from 'react';

type ApiResponse = { message: string };

export default function App() {
  const [message, setMessage] = useState('Łączenie z Symfony...');

  useEffect(() => {
    const controller = new AbortController();

    fetch('/api/ping', { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<ApiResponse>;
      })
      .then(data => setMessage(data.message))
      .catch(error => {
        if (error.name !== 'AbortError') setMessage('API niedostępne');
      });

    return () => controller.abort();
  }, []);

  return (
    <main style={{ fontFamily: 'system-ui', maxWidth: 760, margin: '60px auto', padding: 24 }}>
      <h1>SupportDesk</h1>
      <p>React + TypeScript + Symfony</p>
      <h2>{message}</h2>
    </main>
  );
}
TS
  touch frontend/src/.supportdesk-init
fi

printf '\n[4/4] Uruchamiam Docker Compose...\n'
docker compose up -d --build
printf '\nGotowe!\nReact: http://localhost:5174\nSymfony API: http://localhost:8081/api/ping\nMySQL: localhost:3308\n'
