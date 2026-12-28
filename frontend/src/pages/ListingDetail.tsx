import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import type { Listing } from '../listings';

export default function ListingDetail() {
  const { id } = useParams();
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function chargerAnnonce() {
      try {
        const res = await fetch(`/api/annonces/${id}`);
        if (res.ok) {
          const data = await res.json();
          setListing(data);
        } 
        else if (res.status === 404) {
          setError('Annonce introuvable.');
        }
        else {
          setError('Impossible de charger cette annonce, réessayez dans un instant.');
        }
      } 
      catch {
        setError('Impossible de charger cette annonce.');
      }

      setLoading(false);
    }

    chargerAnnonce();
  }, [id]);

  let contenu;

  if (loading) {
    contenu = <p>Chargement...</p>;
  } 
  
  else if (error !== '' || listing === null) {
    contenu = (
      <div>
        <p>{error}</p>
        <Link to="/listings" className="btn-white">Retour aux annonces</Link>
      </div>
    );
  } 
  
  else {
    const dateMaj = new Date(listing.updatedAt).toLocaleDateString('fr-FR');

    contenu = (
      <div>
        <Link to="/listings" className="section-link">Retour aux annonces</Link>

        <div className="detail-card">
          <h1>{listing.title}</h1>
          <p className="detail-price">{listing.price} €</p>

          <p><strong>Catégorie:</strong> {listing.category}</p>
          <p><strong>État:</strong> {listing.condition}</p>
          <p><strong>Statut:</strong> {listing.status}</p>
          <p><strong>Vendeur:</strong> {listing.sellerUsername}</p>
          <p><strong>Dernière mise à jour:</strong> {dateMaj}</p>

          {listing.description !== '' && (
            <p><strong>Description:</strong> {listing.description}</p>
          )}
          
        </div>
      </div>
    );
  }

  return (
    <main className="home">
      {contenu}
    </main>
  );
}
