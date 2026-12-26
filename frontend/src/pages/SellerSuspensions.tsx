import { useEffect, useState } from 'react';
import type { User } from '../auth';

interface Seller extends User {
  suspended: boolean;
}

export default function SellerSuspensions() {
  const [sellers, setSellers] = useState<Seller[] | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/admin/users', { signal: controller.signal });
        if (!response.ok) throw new Error();
        setSellers(await response.json());
      } catch {
        if (!controller.signal.aborted) setError('Impossible de charger les vendeurs.');
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  async function toggle(seller: Seller) {
    setPending(seller.id);
    setError('');
    try {
      const response = await fetch(`/api/admin/users/${encodeURIComponent(seller.id)}/suspension`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ suspended: !seller.suspended }),
      });
      if (!response.ok) throw new Error();
      const updated: Seller = await response.json();
      setSellers((current) => current?.map((row) => row.id === updated.id ? updated : row) ?? null);
    } catch {
      setError(`Impossible de modifier la suspension de ${seller.username}.`);
    } finally {
      setPending(null);
    }
  }

  async function deconnecter(seller: Seller) {
    setError('');
    setMessage('');

    try {
      const response = await fetch(`/api/admin/users/${seller.id}/logout`, {
        method: 'POST',
      });

      if (response.ok) {
        setMessage(seller.username + ' a été déconnecté.');
      }
      else {
        setError('Erreur lors de la déconnexion.');
      }
    }
    catch {
      setError('Erreur lors de la déconnexion.');
    }
  }

  return (
    <main>
      <h2>Suspension des vendeurs</h2>
      {error && <p role="alert">{error}</p>}
      {message !== '' && <p>{message}</p>}
      {!sellers && !error && <p role="status">Chargement…</p>}
      {sellers?.length === 0 && <p>Aucun vendeur.</p>}
      {!!sellers?.length && (
        <table>
          <thead><tr><th>Compte</th><th>Statut</th><th>Action</th></tr></thead>
          <tbody>
            {sellers.map((seller) => (
              <tr key={seller.id}>
                <th scope="row">{seller.username}</th>
                <td>{seller.suspended ? 'Suspendu' : 'Actif'}</td>
                <td>
                  <div className="admin-actions">
                    <button disabled={pending !== null} onClick={() => void toggle(seller)}>
                      {seller.suspended ? 'Réactiver' : 'Suspendre'}
                    </button>
                    <button disabled={pending !== null} onClick={() => deconnecter(seller)}>
                      Déconnecter
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
