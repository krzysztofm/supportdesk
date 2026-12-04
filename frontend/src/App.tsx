import TicketList from './components/TicketList';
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
      <TicketList />
    </main>
  );
}
