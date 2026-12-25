import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { CATEGORIES, CONDITIONS, STATUSES } from '../listings';
import type { Listing } from '../listings';

function Select({ label, name, options, value }: { label: string; name: string; options: string[]; value: string }) {
  return (
    <label>
      {label}
      <select name={name} defaultValue={value}>
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
    </label>
  );
}

export default function EditListingForm({ listing, onRemove }: { listing: Listing; onRemove: (id: string) => void }) {
  const [message, setMessage] = useState('');

  async function retirer() {
    try {
      const response = await fetch(`/api/my/annonces/${listing.id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        onRemove(listing.id);
      }
      else {
        setMessage('Impossible de retirer cette annonce.');
      }
    }
    catch {
      setMessage('Impossible de retirer cette annonce.');
    }
  }

  async function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const response = await fetch(`/api/my/annonces/${listing.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...fields, price: Number(fields.price) }),
    });
    const body = await response.json().catch(() => ({}));
    setMessage(response.ok ? 'Enregistré.' : body.error ?? 'Échec de l\'enregistrement.');
  }

  return (
    <form className="listing-form" onSubmit={save} onChange={() => setMessage('')}>
      <label>
        Objet
        <input name="title" defaultValue={listing.title} required maxLength={100} />
      </label>
      <label>
        Description
        <textarea name="description" defaultValue={listing.description} maxLength={1000} />
      </label>
      <label>
        Prix (€)
        <input name="price" type="number" min="0" step="0.01" defaultValue={listing.price} required />
      </label>
      <Select label="Catégorie" name="category" options={CATEGORIES} value={listing.category} />
      <Select label="État" name="condition" options={CONDITIONS} value={listing.condition} />
      <Select label="Statut" name="status" options={STATUSES} value={listing.status} />
      <div className="admin-actions">
        <button type="submit">Enregistrer</button>
        <button type="button" onClick={retirer}>Retirer</button>
      </div>
      <p role="status">{message}</p>
    </form>
  );
}
