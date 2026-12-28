import { useEffect, useState } from 'react';
import { checkHealth } from './api/health.js';

export default function App() {
  const [status, setStatus] = useState('Checking backend...');

  useEffect(() => {
    let active = true;
    checkHealth()
      .then(data => {
        if (active) {
          setStatus(data.status === 'ok' ? 'Backend online' : 'Backend status unknown');
        }
      })
      .catch(() => {
        if (active) setStatus('Backend not reachable');
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <main>
      <h1>MomentGrid</h1>
      <p role="status">{status}</p>
      <p>Project foundation. Research, editing, and publishing modules are not implemented yet.</p>
    </main>
  );
}
