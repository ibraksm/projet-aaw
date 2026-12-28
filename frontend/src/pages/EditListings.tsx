import { useEffect, useState } from 'react';
import type { SubmitEvent } from 'react';
import EditListingForm from '../components/EditListingForm';
import { CATEGORIES, CONDITIONS } from '../listings';
import type { Listing } from '../listings';

export default function EditListings() {
  const [listings, setListings] = useState<Listing[]>();
  const [error, setError] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [condition, setCondition] = useState(CONDITIONS[0]);
  const [publishMessage, setPublishMessage] = useState('');

  useEffect(() => {
    async function load() {
      const response = await fetch('/api/my/annonces');
      if (response.status === 401) return setError('Connectez-vous pour modifier vos annonces.');
      if (!response.ok) throw new Error();
      setListings(await response.json());
    }
    load().catch(() => setError('Impossible de charger vos annonces.'));
  }, []);

  async function publier(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setPublishMessage('');

    try {
      const response = await fetch('/api/my/annonces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title,
          description: description,
          price: Number(price),
          category: category,
          condition: condition,
        }),
      });

      if (response.ok) {
        const nouvelle = await response.json();
        const nouvelleListe = [nouvelle];

        if (listings) {
          for (const item of listings) {
            nouvelleListe.push(item);
          }
        }

        setListings(nouvelleListe);
        setTitle('');
        setDescription('');
        setPrice('');
        setPublishMessage('Annonce publiée.');
      }
      else {
        const data = await response.json();
        setPublishMessage(data.error);
      }
    }
    catch {
      setPublishMessage('Échec de la publication.');
    }
  }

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

      {listings !== undefined && (
        <form className="publish-form" onSubmit={publier}>
          <h3>Publier une annonce</h3>

          <label>
            Objet
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={100}
            />
          </label>

          <label>
            Description
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1000}
            />
          </label>

          <label>
            Prix (€)
            <input
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
            />
          </label>

          <label>
            Catégorie
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </label>

          <label>
            État
            <select value={condition} onChange={(e) => setCondition(e.target.value)}>
              {CONDITIONS.map((cond) => (
                <option key={cond} value={cond}>{cond}</option>
              ))}
            </select>
          </label>

          <button type="submit">Publier</button>
          {publishMessage !== '' && <p>{publishMessage}</p>}
        </form>
      )}

      {listings?.length === 0 && <p>Vous n'avez aucune annonce.</p>}
      {listings?.map((listing) => (
        <EditListingForm key={listing.id} listing={listing} onRemove={retirerDeLaListe} />
      ))}
    </main>
  );
}
