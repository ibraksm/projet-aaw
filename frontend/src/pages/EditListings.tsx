import { useEffect, useState } from 'react';
import EditListingForm from '../components/EditListingForm';
import type { Listing } from '../listings';

export default function EditListings() {
  const [listings, setListings] = useState<Listing[]>();
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      const response = await fetch('/api/my/annonces');
      if (response.status === 401) return setError('Connectez-vous pour modifier vos annonces.');
      if (!response.ok) throw new Error();
      setListings(await response.json());
    }
    load().catch(() => setError('Impossible de charger vos annonces.'));
  }, []);

  function retirerDeLaListe(id: string) {
    if (!listings) {
      return;
    }

    const nouvelleListe = [];
    for (const item of listings) {
      if (item.id !== id) {
        nouvelleListe.push(item);
      }
    }
    setListings(nouvelleListe);
  }

  return (
    <main>
      <h2>Mes annonces</h2>
      {error && <p>{error}</p>}
      {listings?.length === 0 && <p>Vous n'avez aucune annonce.</p>}
      {listings?.map((listing) => (
        <EditListingForm key={listing.id} listing={listing} onRemove={retirerDeLaListe} />
      ))}
    </main>
  );
}
