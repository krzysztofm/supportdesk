import { useState } from 'react';
import type { FormEvent } from 'react';
import { login } from '../api/auth';
import type { Session } from '../api/auth';

export default function LoginForm({ onLogin }: { onLogin: (session: Session) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError('');
    try {
      onLogin(await login(email, password));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Nie udało się zalogować');
    } finally {
      setPassword('');
      setPending(false);
    }
  }

  return (
    <form className="login-form" onSubmit={submit}>
      <h2>Zaloguj się</h2>
      <p className="muted">Wprowadź dane swojego konta.</p>
      <label htmlFor="login-email">E-mail</label>
      <input id="login-email" type="email" autoComplete="username" required value={email}
        onChange={event => setEmail(event.target.value)} disabled={pending} />
      <label htmlFor="login-password">Hasło</label>
      <input id="login-password" type="password" autoComplete="current-password" required value={password}
        onChange={event => setPassword(event.target.value)} disabled={pending} />
      {error && <p className="message message-error" role="alert">{error}</p>}
      <button className="button primary" type="submit" disabled={pending}>{pending ? 'Logowanie...' : 'Zaloguj'}</button>
    </form>
  );
}
