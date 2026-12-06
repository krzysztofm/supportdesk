import { useState } from 'react';
import { fetchUsers } from '../api/auth';
import type { User } from '../api/auth';
import { ApiError } from '../api/http';

type Props = { token: string; onUnauthorized: (token: string) => void };

export default function AdminUsers({ token, onUnauthorized }: Props) {
  const [users, setUsers] = useState<User[] | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    setPending(true);
    setError('');
    try {
      setUsers(await fetchUsers(token));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) onUnauthorized(token);
      setError(cause instanceof Error ? cause.message : 'Błąd pobierania użytkowników');
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="admin-users">
      <h2>Administracja</h2>
      <button type="button" disabled={pending} onClick={() => void load()}>
        {pending ? 'Ładowanie...' : 'Pokaż użytkowników'}
      </button>
      {error && <p role="alert">{error}</p>}
      {users && <ul>{users.map(user => <li key={user.id}>{user.email} ({user.roles.join(', ')})</li>)}</ul>}
    </section>
  );
}
