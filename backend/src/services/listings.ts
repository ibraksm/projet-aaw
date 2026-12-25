// Règles métier, communes au site et au bot.
import { Category, Condition, Status } from "../models/index.ts";
import type { Listing, User } from "../models/index.ts";
import type { Database } from "./database.ts";

export class ListingError extends Error {
  readonly status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export type ListingFields = Pick<Listing, "category" | "title" | "description" | "price" | "condition">;
export type ListingChanges = Partial<ListingFields & Pick<Listing, "status">>;

function limit(name: "MAX_PRICE" | "MAX_ACTIVE_LISTINGS") {
  const raw = process.env[name];
  const value = Number(raw);
  if (!raw?.trim() || !Number.isFinite(value) || value < 0 ||
      (name === "MAX_ACTIVE_LISTINGS" && !Number.isSafeInteger(value))) {
    throw new ListingError("Règles de publication non configurées", 503);
  }
  return value;
}

function oneOf<T extends string>(values: Record<string, T>, value: unknown, label: string): T {
  if (!Object.values(values).includes(value as T)) throw new ListingError(`${label} invalide`);
  return value as T;
}

function text(value: unknown, label: string, max: number, required: boolean): string {
  if (typeof value !== "string") throw new ListingError(`${label} invalide`);
  const trimmed = value.trim();
  if (required && !trimmed) throw new ListingError(`${label} obligatoire`);
  if (trimmed.length > max) throw new ListingError(`${label} : ${max} caractères au maximum`);
  return trimmed;
}

function price(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new ListingError("Prix invalide");
  }
  const max = limit("MAX_PRICE");
  if (value > max) throw new ListingError(`Prix maximum : ${max} €`);
  return value;
}

const validators = {
  category: (v: unknown) => oneOf(Category, v, "Catégorie"),
  title: (v: unknown) => text(v, "Objet", 100, true),
  description: (v: unknown) => text(v, "Description", 1000, false),
  price,
  condition: (v: unknown) => oneOf(Condition, v, "État"),
};

async function checkActiveLimit(db: Database, sellerId: string) {
  const max = limit("MAX_ACTIVE_LISTINGS");
  const active = (await db.getListings()).filter(
    (l) => l.sellerId === sellerId && l.status === Status.AVAILABLE,
  );
  if (active.length >= max) {
    throw new ListingError(`Maximum ${max} annonces disponibles par personne`);
  }
}

function checkNotSuspended(user: User) {
  if (user.suspended) throw new ListingError("Votre compte vendeur est suspendu", 403);
}

// Valide les seuls champs présents ; tout autre champ (id, vendeur...) est ignoré
function parseFields(input: Record<string, unknown>) {
  const changes: ListingChanges = {};
  if (input.category !== undefined) changes.category = validators.category(input.category);
  if (input.title !== undefined) changes.title = validators.title(input.title);
  if (input.description !== undefined) changes.description = validators.description(input.description);
  if (input.price !== undefined) changes.price = validators.price(input.price);
  if (input.condition !== undefined) changes.condition = validators.condition(input.condition);
  return changes;
}

function priceBound(value: unknown, name: string) {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || !value.trim() || !Number.isFinite(Number(value)) || Number(value) < 0) {
    throw new ListingError(`${name} invalide`);
  }
  return Number(value);
}

export async function filterListings(db: Database, query: Record<string, unknown> = {}) {
  const category = query.category === undefined ? undefined : oneOf(Category, query.category, "Catégorie");
  const status = query.status === undefined ? undefined : oneOf(Status, query.status, "Statut");
  const min = priceBound(query.minPrice, "Prix minimum");
  const max = priceBound(query.maxPrice, "Prix maximum");
  if (min !== undefined && max !== undefined && min > max) {
    throw new ListingError("Le prix minimum dépasse le prix maximum");
  }

  return (await db.getListings()).filter((listing) =>
    (listing.status === Status.AVAILABLE || listing.status === Status.SOLD) &&
    (category === undefined || listing.category === category) &&
    (status === undefined || listing.status === status) &&
    (min === undefined || listing.price >= min) &&
    (max === undefined || listing.price <= max),
  );
}

// Le quota et la mise à jour du tableur doivent passer ensemble, sur le site comme sur le bot.
const writesByDatabase = new WeakMap<Database, Promise<unknown>>();

function runListingWrite<T>(db: Database, write: () => Promise<T>): Promise<T> {
  const previous = writesByDatabase.get(db) ?? Promise.resolve();
  const next = previous.catch(() => undefined).then(write);
  writesByDatabase.set(db, next);
  return next;
}

export async function publishListing(db: Database, user: User, input: Record<keyof ListingFields, unknown>) {
  const fields: ListingFields = {
    category: validators.category(input.category),
    title: validators.title(input.title),
    description: validators.description(input.description),
    price: validators.price(input.price),
    condition: validators.condition(input.condition),
  };
  return runListingWrite(db, async () => {
    const seller = await db.getUserById(user.id);
    if (!seller) throw new ListingError("Vendeur introuvable", 404);
    checkNotSuspended(seller);
    await checkActiveLimit(db, seller.id);
    return db.createListing({ ...fields, sellerId: seller.id });
  });
}

export async function ownListings(db: Database, user: User) {
  return (await db.getListings()).filter((l) => l.sellerId === user.id && l.status !== Status.REMOVED);
}

export async function editListing(db: Database, user: User, id: string, input: Record<string, unknown>) {
  return runListingWrite(db, async () => {
    const seller = await db.getUserById(user.id);
    if (!seller) throw new ListingError("Vendeur introuvable", 404);
    checkNotSuspended(seller);
    // Une annonce d'autrui est traitée comme inexistante
    const listing = (await ownListings(db, user)).find((l) => l.id === id);
    if (!listing) throw new ListingError("Annonce introuvable", 404);

    const changes = parseFields(input);
    if (input.status !== undefined) {
      changes.status = oneOf(Status, input.status, "Statut");
      if (changes.status === Status.REMOVED) throw new ListingError("Statut invalide");
      if (changes.status === Status.AVAILABLE && listing.status !== Status.AVAILABLE) {
        await checkActiveLimit(db, user.id);
      }
    }
    return (await db.updateListing(id, changes))!;
  });
}

export async function removeOwnListing(db: Database, user: User, id: string) {
  return runListingWrite(db, async () => {
    const listing = await db.getListingById(id);
    if (listing?.sellerId !== user.id || listing.status === Status.REMOVED) {
      throw new ListingError("Annonce introuvable", 404);
    }
    await db.updateListing(id, { status: Status.REMOVED });
  });
}

export async function setSellerSuspension(db: Database, id: string, suspended: boolean) {
  return runListingWrite(db, () => db.updateUser(id, { suspended }));
}

/** Toute annonce, tout statut ; retirer = statut "Retiré" */
export async function adminEditListing(db: Database, id: string, input: Record<string, unknown>) {
  const changes = parseFields(input);
  if (input.status !== undefined) changes.status = oneOf(Status, input.status, "Statut");

  return runListingWrite(db, async () => {
    const listing = await db.getListingById(id);
    if (!listing) throw new ListingError("Annonce introuvable", 404);
    if (changes.status === Status.AVAILABLE && listing.status !== Status.AVAILABLE) {
      await checkActiveLimit(db, listing.sellerId);
    }
    return (await db.updateListing(id, changes))!;
  });
}

export async function getPublicListing(db: Database, id: string) {
  const listing = await db.getListingById(id);

  if (!listing) {
    throw new ListingError("Annonce introuvable", 404);
  }

  // Si l'annonce n'est ni disponible ni vendue (En pause ou Retiré) -> erreur 404 aussi
  if (listing.status !== Status.AVAILABLE && listing.status !== Status.SOLD) {
    throw new ListingError("Annonce introuvable", 404);
  }

  const seller = await db.getUserById(listing.sellerId);
  let sellerUsername = "Inconnu";
  if (seller) {
    sellerUsername = seller.username;
  }

  // On renvoie l'annonce avec le nom du vendeur en plus
  return {
    ...listing,
    sellerUsername: sellerUsername,
  };
}
