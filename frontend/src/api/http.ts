export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function apiRequest<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  if (options.body) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(path, { ...options, headers, cache: 'no-store' });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const message = response.status === 401 ? 'Nieprawidłowe dane logowania lub wygasła sesja'
      : response.status === 403 ? 'Brak uprawnień'
      : typeof body?.error === 'string' ? body.error : `Błąd API (HTTP ${response.status})`;
    throw new ApiError(response.status, message);
  }
  return response.json() as Promise<T>;
}
