import { apiRequest } from './http';

export type User = { id: number; email: string; roles: string[] };
export type Session = { token: string; user: User };

export async function login(email: string, password: string): Promise<Session> {
  const { token } = await apiRequest<{ token: string }>('/api/login', {
    method: 'POST', body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
  });
  if (typeof token !== 'string' || !token) throw new Error('Serwer nie zwrócił tokenu');
  const user = await apiRequest<User>('/api/me', {}, token);
  return { token, user };
}

export function fetchUsers(token: string): Promise<User[]> {
  return apiRequest<User[]>('/api/admin/users', {}, token);
}
