import { useEffect, useState } from 'react';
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
  const [pending, setPending] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState<User | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('ROLE_USER');

  useEffect(() => {
    const controller = new AbortController();

    async function loadInitialUsers() {
      try {
        const data = await fetchUsers(token, controller.signal);
        if (!controller.signal.aborted) setUsers(data);
      } catch (cause) {
        if (controller.signal.aborted) return;
        if (cause instanceof ApiError && cause.status === 401) onUnauthorized(token);
        else setError(cause instanceof Error ? cause.message : 'Błąd pobierania użytkowników');
      } finally {
        if (!controller.signal.aborted) setPending(false);
      }
    }

    void loadInitialUsers();
    return () => controller.abort();
  }, [token, onUnauthorized]);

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
    if (pending || users === null) return;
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
    <section className="page-section admin-users">
      <div className="page-heading">
        <p className="eyebrow">Administracja</p>
        <h1>Użytkownicy</h1>
        <p>Zarządzaj kontami, rolami i hasłami użytkowników.</p>
      </div>
      {error && <p className="message message-error" role="alert">{error}</p>}
      {notice && <p className="message message-success" role="status">{notice}</p>}
      <div className="users-grid">
        <div className="panel table-panel">
          <div className="panel-toolbar">
            <div><h2>Lista użytkowników</h2><p>{users === null ? (pending ? 'Ładowanie…' : 'Pobierz listę kont') : `${users.length} kont`}</p></div>
            <button className="button" type="button" disabled={pending} onClick={() => void load()}>
              {pending && users === null ? 'Ładowanie…' : users === null ? 'Pokaż użytkowników' : 'Odśwież listę'}
            </button>
          </div>
          {users === null ? <p className="empty-state">{pending ? 'Ładowanie użytkowników…' : 'Kliknij przycisk, aby pobrać użytkowników.'}</p> : users.length === 0 ? (
            <p className="empty-state">Brak użytkowników.</p>
          ) : (
            <div className="table-scroll" tabIndex={0} role="region" aria-label="Lista użytkowników">
              <table className="data-table users-table">
                <thead><tr><th scope="col">E-mail</th><th scope="col">Rola</th><th scope="col">Akcje</th></tr></thead>
                <tbody>
                  {users.map(user => (
                    <tr key={user.id}>
                      <td className="owner-cell"><strong>{user.email}</strong>{user.id === currentUserId && <small className="account-note">Twoje konto</small>}</td>
                      <td><span className={`status-pill ${user.roles.includes('ROLE_ADMIN') ? 'role-admin' : 'role-user'}`}>{user.roles.includes('ROLE_ADMIN') ? 'Administrator' : 'Użytkownik'}</span></td>
                      <td><button className="button small" type="button" disabled={pending} onClick={() => selectUser(user)}>Edytuj</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="panel user-form-panel">
          <form className="login-form admin-user-form" onSubmit={submit}>
            <h2>{editing ? 'Edytuj użytkownika' : 'Dodaj użytkownika'}</h2>
            <div className="form-field">
              <label htmlFor="admin-user-email">E-mail</label>
              <input id="admin-user-email" type="email" autoComplete="off" required maxLength={180} value={email} onChange={event => setEmail(event.target.value)} disabled={pending || editing !== null} />
            </div>
            <div className="form-field">
              <label htmlFor="admin-user-role">Rola</label>
              <select id="admin-user-role" value={role} disabled={pending || editing?.id === currentUserId} onChange={event => setRole(event.target.value === 'ROLE_ADMIN' ? 'ROLE_ADMIN' : 'ROLE_USER')}>
                <option value="ROLE_USER">Użytkownik</option>
                <option value="ROLE_ADMIN">Administrator</option>
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="admin-user-password">{editing ? 'Nowe hasło (opcjonalne)' : 'Hasło'}</label>
              <input id="admin-user-password" type="password" autoComplete="new-password" required={!editing} minLength={12} maxLength={72} value={password} onChange={event => setPassword(event.target.value)} disabled={pending} aria-describedby="password-hint" />
              <small id="password-hint">Hasło: 12–72 bajty. Podczas edycji puste pole zachowuje obecne hasło.</small>
            </div>
            <button className="button primary" type="submit" disabled={pending || users === null}>{pending ? 'Zapisywanie…' : editing ? 'Zapisz zmiany' : 'Utwórz użytkownika'}</button>
            {editing && <button className="button" type="button" disabled={pending} onClick={() => selectUser(null)}>Anuluj</button>}
          </form>
        </div>
      </div>
    </section>
  );
}
