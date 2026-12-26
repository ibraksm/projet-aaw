import { useEffect, useState } from 'react';
import type { Listing } from '../listings';

export default function AdminListings() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    async function chargerAnnonces() {
      try {
        const res = await fetch('/api/admin/annonces');
        if (res.ok) {
          const data = await res.json();
          setListings(data);
        }
        else {
          setError('Impossible de charger les annonces.');
        }
      }
      catch {
        setError('Impossible de charger les annonces.');
      }

      setLoading(false);
    }

    chargerAnnonces();
  }, []);

  async function retirerAnnonce(id: string) {
    setError('');
    setMessage('');

    try {
      const res = await fetch(`/api/admin/annonces/${id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        const updated = await res.json();
        const nouvelleListe = [];

        for (const item of listings) {
          if (item.id === id) {
            nouvelleListe.push(updated);
          }
          else {
            nouvelleListe.push(item);
          }
        }

        setListings(nouvelleListe);
        setMessage('Annonce retirée.');
      }
      else {
        setError('Impossible de retirer cette annonce.');
      }
    }
    catch {
      setError('Impossible de retirer cette annonce.');
    }
  }

  let contenu;

  if (loading) {
    contenu = <p>Chargement des annonces...</p>;
  }
  else if (listings.length === 0) {
    contenu = <p>Aucune annonce.</p>;
  }
  else {
    contenu = (
      <div>
        {listings.map((item) => (
          <div key={item.id} className="admin-card">
            <h3>{item.title}</h3>
            <p>{item.price} € - {item.category} - {item.condition}</p>
            <p>Statut : {item.status}</p>

            {item.status !== 'Retiré' && (
              <div className="admin-actions">
                <button type="button" onClick={() => retirerAnnonce(item.id)}>
                  Retirer
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    );
  }

  return (
    <main className="admin-page">
      <h2>Gestion des annonces</h2>
      {error !== '' && <p>{error}</p>}
      {message !== '' && <p>{message}</p>}
      {contenu}
    </main>
  );
}
