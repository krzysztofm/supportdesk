import { useCallback, useState } from 'react';
import TicketList from './components/TicketList';
import LoginForm from './components/LoginForm';
import AdminUsers from './components/AdminUsers';
import type { Session } from './api/auth';
import './auth.css';

type View = 'tickets' | 'users';

export default function App() {
  const [auth, setAuth] = useState<{ session: Session | null; expired: boolean }>({ session: null, expired: false });
  const [view, setView] = useState<View>('tickets');
  const { session, expired } = auth;

  const onUnauthorized = useCallback((token: string) => {
    // Ignore late errors from a previous login.
    setAuth(current => current.session?.token === token ? { session: null, expired: true } : current);
  }, []);

  function onLogin(value: Session) {
    setView('tickets');
    setAuth({ session: value, expired: false });
  }

  function logout() {
    setAuth({ session: null, expired: false });
  }

  if (!session) {
    return (
      <main className="login-page">
        <div className="login-intro">
          <span className="brand-mark" aria-hidden="true">S</span>
          <h1>SupportDesk</h1>
          <p>Twoje centrum wsparcia technicznego.</p>
        </div>
        <div className="login-card panel">
          {expired && <p className="message" role="status">Sesja wygasła. Zaloguj się ponownie.</p>}
          <LoginForm onLogin={onLogin} />
        </div>
      </main>
    );
  }

  const isAdmin = session.user.roles.includes('ROLE_ADMIN');

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">S</span>
          <div><strong>SupportDesk</strong><small>Centrum wsparcia</small></div>
        </div>
        <nav className="navigation" aria-label="Menu główne">
          <span className="nav-label">Panel {isAdmin ? 'administratora' : 'użytkownika'}</span>
          <button type="button" aria-current={view === 'tickets' ? 'page' : undefined} onClick={() => setView('tickets')}>
            {isAdmin ? 'Zgłoszenia' : 'Moje zgłoszenia'}
          </button>
          {isAdmin && (
            <button type="button" aria-current={view === 'users' ? 'page' : undefined} onClick={() => setView('users')}>
              Użytkownicy
            </button>
          )}
        </nav>
        <div className="sidebar-footer">System obsługi zgłoszeń</div>
      </aside>
      <div className="workspace">
        <header className="session-header">
          <div className="session-identity">
            <strong>{session.user.email}</strong>
            <small>{isAdmin ? 'Administrator' : 'Użytkownik'}</small>
          </div>
          <button type="button" className="button" onClick={logout}>Wyloguj</button>
        </header>
        <main className="workspace-content">
          <div hidden={view !== 'tickets'}>
            <TicketList key={'tickets-' + session.token} token={session.token} isAdmin={isAdmin} onUnauthorized={onUnauthorized} />
          </div>
          {isAdmin && (
            <div hidden={view !== 'users'}>
              <AdminUsers key={'admin-' + session.token} token={session.token} currentUserId={session.user.id} onUnauthorized={onUnauthorized} />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
