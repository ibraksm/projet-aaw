import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import type { User } from '../auth';

export default function AuthCallback({ onLogin }: { onLogin: (user: User) => void }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const sent = useRef(false);
  const code = params.get('code');
  const state = params.get('state');

  useEffect(() => {
    if (!code || sent.current) return;
    sent.current = true;

    async function finishLogin() {
      const response = await fetch('/api/auth/discord/callback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, state }),
      });
      if (!response.ok) throw new Error();
      onLogin(await response.json());
      navigate('/', { replace: true });
    }

    finishLogin().catch(() => setError('La connexion a échoué.'));
  }, [code, state, navigate, onLogin]);

  const message = code ? error : 'Connexion annulée.';

  return (
    <main>
      <p>{message || 'Connexion en cours…'}</p>
      {message && <Link to="/">Retour à l'accueil</Link>}
    </main>
  );
}
