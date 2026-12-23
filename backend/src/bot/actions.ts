// Ce que font les commandes, sans dépendre de discord.js (donc testable).
import { Status } from "../models/index.ts";
import type { User } from "../models/index.ts";
import type { Database } from "../services/database.ts";
import { editListing, ListingError, ownListings, publishListing } from "../services/listings.ts";
import type { ListingFields } from "../services/listings.ts";

// Même règle que le site : sans session valide (expirée ou révoquée), refus
async function sessionUser(db: Database, discordId: string): Promise<User> {
  const user = await db.getUserByDiscordId(discordId);
  if (!user || !(await db.hasActiveSession(user.id))) {
    throw new ListingError("Session absente ou expirée : connectez-vous d'abord sur le site.", 401);
  }
  return user;
}

export async function publish(db: Database, discordId: string, input: Record<keyof ListingFields, unknown>) {
  const listing = await publishListing(db, await sessionUser(db, discordId), input);
  return `Annonce publiée : ${listing.title}, ${listing.price} €`;
}

export async function markSold(db: Database, discordId: string, listingId: string) {
  const user = await sessionUser(db, discordId);
  const listing = await editListing(db, user, listingId, { status: Status.SOLD });
  return `Annonce marquée comme vendue : ${listing.title}`;
}

/** Annonces proposées pendant la saisie de la commande "vendu" */
export async function sellableListings(db: Database, discordId: string, typed: string) {
  const user = await sessionUser(db, discordId);
  return (await ownListings(db, user))
    .filter((l) => l.status !== Status.SOLD && l.title.toLowerCase().includes(typed.toLowerCase()))
    .slice(0, 25) // limite de Discord
    .map((l) => ({ name: `${l.title} (${l.price} €)`.slice(0, 100), value: l.id }));
}
