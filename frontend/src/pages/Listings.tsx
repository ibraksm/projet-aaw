import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { CATEGORIES } from '../listings';
import type { Listing } from '../listings';

export default function Listings() {
  const [searchParams] = useSearchParams();
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [status, setStatus] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function chargerAnnonces() {
      setError('');

      const params = new URLSearchParams();
      if (category !== '') {
        params.set('category', category);
      }
      if (status !== '') {
        params.set('status', status);
      }
      if (minPrice !== '') {
        params.set('minPrice', minPrice);
      }
      if (maxPrice !== '') {
        params.set('maxPrice', maxPrice);
      }

      try {
        const res = await fetch('/api/annonces?' + params.toString(), { signal: controller.signal });
        if (res.ok) {
          const data = await res.json();
          setListings(data);
        } 
        else {
          const body = await res.json().catch(() => ({}));
          setError(body.error || 'Impossible de charger les annonces.');
        }
      } 
      catch {
        if (controller.signal.aborted) {
          return;
        }
        setError('Impossible de charger les annonces.');
      }

      setLoading(false);
    }

    // Délai pour ne pas lancer une requête à chaque chiffre tapé ; le nettoyage annule la requête périmée.
    const timer = setTimeout(chargerAnnonces, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [category, status, minPrice, maxPrice]);

  let contenu;

  if (loading) {
    contenu = <p>Chargement des annonces...</p>;
  } 
  else if (error !== '') {
    contenu = <p>{error}</p>;
  } 
  else if (listings.length === 0) {
    contenu = <p>Aucune annonce trouvée.</p>;
  } 
  else {
    contenu = (
      <div className="cards">
        {listings.map((item) => (
          <Link to={`/listings/${item.id}`} key={item.id} className="card">
            <h3>{item.title}</h3>
            <p>{item.price} € - {item.condition}</p>
            <p>{item.category} - {item.status}</p>
          </Link>
        ))}
      </div>
    );
  }

  return (
    <main className="home">
      <h1>Toutes les annonces</h1>

      <div className="filters">
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Toutes les catégories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>

        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tous les statuts</option>
          <option value="Disponible">Disponible</option>
          <option value="Vendu">Vendu</option>
        </select>

        <input
          type="number"
          min="0"
          placeholder="Prix min (€)"
          value={minPrice}
          onChange={(e) => setMinPrice(e.target.value)}
        />

        <input
          type="number"
          min="0"
          placeholder="Prix max (€)"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
        />
      </div>

      {contenu}
    </main>
  );
}
