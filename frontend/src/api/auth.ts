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

export function fetchUsers(token: string, signal?: AbortSignal): Promise<User[]> {
  return apiRequest<User[]>('/api/admin/users', { signal }, token);
}

export type UserRole = 'ROLE_USER' | 'ROLE_ADMIN';

export function createUser(token: string, email: string, password: string, role: UserRole): Promise<User> {
  return apiRequest<User>('/api/admin/users', {
    method: 'POST',
    body: JSON.stringify({ email, password, role }),
  }, token);
}

export function updateUser(token: string, id: number, role: UserRole, password?: string): Promise<User> {
  return apiRequest<User>(`/api/admin/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ role, password }),
  }, token);
}
