import { useState } from 'react';
import type { FormEvent } from 'react';
import { createUser, fetchUsers, updateUser } from '../api/auth';
import type { User, UserRole } from '../api/auth';
import { ApiError } from '../api/http';

type Props = {
  token: string;
  currentUserId: number;
  onUnauthorized: (token: string) => void;
};

export default function AdminUsers({ token, currentUserId, onUnauthorized }: Props) {
  const [users, setUsers] = useState<User[] | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState<User | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('ROLE_USER');

  function reportError(cause: unknown) {
    if (cause instanceof ApiError && cause.status === 401) onUnauthorized(token);
    setError(cause instanceof Error ? cause.message : 'Błąd operacji');
  }

  async function load() {
    if (pending) return;
    setPending(true);
    setError('');
    setNotice('');
    try {
      setUsers(await fetchUsers(token));
    } catch (cause) {
      reportError(cause);
    } finally {
      setPending(false);
    }
  }

  function selectUser(user: User | null) {
    setEditing(user);
    setEmail(user?.email ?? '');
    setPassword('');
    setRole(user?.roles.includes('ROLE_ADMIN') ? 'ROLE_ADMIN' : 'ROLE_USER');
    setError('');
    setNotice('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError('');
    setNotice('');
    try {
      const saved = editing
        ? await updateUser(token, editing.id, role, password || undefined)
        : await createUser(token, email.trim(), password, role);

      setUsers(current => current === null ? null : editing
        ? current.map(user => user.id === saved.id ? saved : user)
        : [...current, saved]);
      selectUser(null);
      setNotice(editing ? 'Zapisano zmiany użytkownika.' : 'Utworzono użytkownika.');
    } catch (cause) {
      reportError(cause);
    } finally {
      setPassword('');
      setPending(false);
    }
  }

  return (
    <section className="admin-users">
      <h2>Użytkownicy</h2>
      <button type="button" disabled={pending} onClick={() => void load()}>
        {users === null ? 'Pokaż użytkowników' : 'Odśwież listę'}
      </button>
      {users !== null && (
        <>
          <ul>
            {users.map(user => (
              <li key={user.id}>
                {user.email} · {user.roles.includes('ROLE_ADMIN') ? 'Administrator' : 'Użytkownik'}{' '}
                <button type="button" disabled={pending} onClick={() => selectUser(user)}>Edytuj</button>
              </li>
            ))}
          </ul>
          <form className="login-form admin-user-form" onSubmit={submit}>
            <h3>{editing ? 'Edytuj użytkownika' : 'Dodaj użytkownika'}</h3>
            <label htmlFor="admin-user-email">E-mail</label>
            <input id="admin-user-email" type="email" autoComplete="off" required maxLength={180}
              value={email} onChange={event => setEmail(event.target.value)} disabled={pending || editing !== null} />
            <label htmlFor="admin-user-role">Rola</label>
            <select id="admin-user-role" value={role} disabled={pending || editing?.id === currentUserId}
              onChange={event => setRole(event.target.value === 'ROLE_ADMIN' ? 'ROLE_ADMIN' : 'ROLE_USER')}>
              <option value="ROLE_USER">Użytkownik</option>
              <option value="ROLE_ADMIN">Administrator</option>
            </select>
            <label htmlFor="admin-user-password">{editing ? 'Nowe hasło (opcjonalne)' : 'Hasło'}</label>
            <input id="admin-user-password" type="password" autoComplete="new-password" required={!editing}
              minLength={12} maxLength={72} value={password} onChange={event => setPassword(event.target.value)}
              disabled={pending} />
            <small>Hasło: 12–72 bajty. Podczas edycji puste pole zachowuje obecne hasło.</small>
            <button type="submit" disabled={pending}>{pending ? 'Zapisywanie...' : editing ? 'Zapisz zmiany' : 'Utwórz użytkownika'}</button>
            {editing && <button type="button" disabled={pending} onClick={() => selectUser(null)}>Anuluj</button>}
          </form>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}
