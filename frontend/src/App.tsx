import { useCallback, useState } from 'react';
import TicketList from './components/TicketList';
import LoginForm from './components/LoginForm';
import AdminUsers from './components/AdminUsers';
import type { Session } from './api/auth';
import './auth.css';

export default function App() {
  const [auth, setAuth] = useState<{ session: Session | null; expired: boolean }>({ session: null, expired: false });
  const { session, expired } = auth;

  const onUnauthorized = useCallback((token: string) => {
    // Ignore late errors from a previous login.
    setAuth(current => current.session?.token === token ? { session: null, expired: true } : current);
  }, []);

  function onLogin(value: Session) {
    setAuth({ session: value, expired: false });
  }

  function logout() {
    setAuth({ session: null, expired: false });
  }

  return (
    <main className="supportdesk">
      <h1>SupportDesk</h1>
      <p>React + TypeScript + Symfony</p>
      {!session ? (
        <>
          {expired && <p role="status">Sesja wygasła. Zaloguj się ponownie.</p>}
          <LoginForm onLogin={onLogin} />
        </>
      ) : (
        <>
          <header className="session-header">
            <span>{session.user.email} · {session.user.roles.includes('ROLE_ADMIN') ? 'Administrator' : 'Użytkownik'}</span>
            <button type="button" onClick={logout}>Wyloguj</button>
          </header>
          <TicketList key={'tickets-' + session.token} token={session.token} isAdmin={session.user.roles.includes('ROLE_ADMIN')} onUnauthorized={onUnauthorized} />
          {session.user.roles.includes('ROLE_ADMIN') &&
            <AdminUsers key={'admin-' + session.token} token={session.token} currentUserId={session.user.id} onUnauthorized={onUnauthorized} />}
        </>
      )}
    </main>
  );
}
