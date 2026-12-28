import { useEffect, useState } from 'react';
import { CATEGORIES, CONDITIONS } from '../listings';
import type { Listing } from '../listings';

const ADMIN_STATUSES = ['Disponible', 'En pause', 'Vendu', 'Retiré'];

export default function AdminListings() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [editingId, setEditingId] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editCategory, setEditCategory] = useState(CATEGORIES[0]);
  const [editCondition, setEditCondition] = useState(CONDITIONS[0]);
  const [editStatus, setEditStatus] = useState(ADMIN_STATUSES[0]);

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

  function ouvrirEdition(item: Listing) {
    setError('');
    setMessage('');
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditDescription(item.description);
    setEditPrice(String(item.price));
    setEditCategory(item.category);
    setEditCondition(item.condition);
    setEditStatus(item.status);
  }

  async function enregistrer(id: string) {
    setError('');
    setMessage('');

    try {
      const res = await fetch(`/api/admin/annonces/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editTitle,
          description: editDescription,
          price: Number(editPrice),
          category: editCategory,
          condition: editCondition,
          status: editStatus,
        }),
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
        setEditingId('');
        setMessage('Annonce modifiée.');
      }
      else {
        const data = await res.json();
        setError(data.error);
      }
    }
    catch {
      setError('Erreur lors de la modification.');
    }
  }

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
    contenu = error === '' ? <p>Aucune annonce.</p> : null;
  }
  else {
    contenu = (
      <div>
        {listings.map((item) => {
          if (editingId === item.id) {
            return (
              <div key={item.id} className="admin-card">
                <div className="listing-form">
                  <label>
                    Objet
                    <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
                  </label>

                  <label>
                    Description
                    <textarea value={editDescription} onChange={(e) => setEditDescription(e.target.value)} />
                  </label>

                  <label>
                    Prix (€)
                    <input type="number" min="0" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} />
                  </label>

                  <label>
                    Catégorie
                    <select value={editCategory} onChange={(e) => setEditCategory(e.target.value)}>
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </label>

                  <label>
                    État
                    <select value={editCondition} onChange={(e) => setEditCondition(e.target.value)}>
                      {CONDITIONS.map((cond) => (
                        <option key={cond} value={cond}>{cond}</option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Statut
                    <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)}>
                      {ADMIN_STATUSES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="admin-actions">
                  <button type="button" onClick={() => enregistrer(item.id)}>
                    Enregistrer
                  </button>
                  <button type="button" onClick={() => setEditingId('')}>
                    Annuler
                  </button>
                </div>
              </div>
            );
          }

          return (
            <div key={item.id} className="admin-card">
              <h3>{item.title}</h3>
              <p>{item.price} € - {item.category} - {item.condition}</p>
              <p>Statut : {item.status}</p>

              <div className="admin-actions">
                <button type="button" onClick={() => ouvrirEdition(item)}>
                  Modifier
                </button>
                {item.status !== 'Retiré' && (
                  <button type="button" onClick={() => retirerAnnonce(item.id)}>
                    Retirer
                  </button>
                )}
              </div>
            </div>
          );
        })}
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
