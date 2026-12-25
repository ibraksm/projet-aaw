import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { Listing } from '../listings';

export default function Listings() {
  
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function chargerAnnonces() {
      try {
        const res = await fetch('/api/annonces');
        if (res.ok) {
          const data = await res.json();
          setListings(data);
        } else {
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
      {contenu}
    </main>
  );
}