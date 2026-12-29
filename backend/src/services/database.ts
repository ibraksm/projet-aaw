import { randomUUID } from "node:crypto";
import { Role, Status } from "../models/index.ts";
import type { Category, Condition, Listing, Session, User } from "../models/index.ts";
import { googleSheetStore } from "./spreadsheet.ts";
import type { Cell, SheetStore } from "./spreadsheet.ts";

const text = (cell: Cell | undefined) => String(cell ?? "");

interface Mapping<T> {
  name: string;
  fromRow(row: Cell[]): T;
  toRow(item: T): Cell[];
}

const users: Mapping<User> = {
  name: "Users",
  fromRow: ([id, username, role, discordId, suspended]) => ({
    id: text(id),
    username: text(username),
    role: text(role) as Role,
    discordId: text(discordId),
    suspended: text(suspended).toLowerCase() === "true",
  }),
  toRow: (u) => [u.id, u.username, u.role, u.discordId, u.suspended],
};

const listings: Mapping<Listing> = {
  name: "Listings",
  fromRow: ([id, category, title, description, price, condition, status, sellerId, updatedAt]) => ({
    id: text(id),
    category: text(category) as Category,
    title: text(title),
    description: text(description),
    price: Number(price),
    condition: text(condition) as Condition,
    status: text(status) as Status,
    sellerId: text(sellerId),
    updatedAt: text(updatedAt),
  }),
  toRow: (l) => [l.id, l.category, l.title, l.description, l.price, l.condition, l.status, l.sellerId, l.updatedAt],
};

const sessions: Mapping<Session> = {
  name: "Sessions",
  fromRow: ([token, userId, expiresAt]) => ({
    token: text(token),
    userId: text(userId),
    expiresAt: text(expiresAt),
  }),
  toRow: (s) => [s.token, s.userId, s.expiresAt],
};

const isLive = (s: Session) => Date.parse(s.expiresAt) > Date.now();

// L'API Google Sheets limite les lectures par minute : les lectures de consultation sont gardées quelques secondes.
// Une seule instance du backend écrit dans le tableur, et chaque écriture vide le cache de sa table.
const READ_CACHE_MS = 5000;

export function createDatabase(store: SheetStore, cacheMs = READ_CACHE_MS) {
  const cache = new Map<string, { at: number; rows: Promise<Cell[][]> }>();

  function cachedRead(name: string) {
    const hit = cache.get(name);
    if (hit && Date.now() - hit.at < cacheMs) return hit.rows;
    const rows = store.read(name);
    cache.set(name, { at: Date.now(), rows });
    rows.catch(() => cache.delete(name));
    return rows;
  }

  async function all<T>(table: Mapping<T>): Promise<T[]> {
    const rows = await cachedRead(table.name);
    return rows.filter((row) => text(row[0]) !== "").map(table.fromRow);
  }

  async function insert<T>(table: Mapping<T>, item: T): Promise<T> {
    cache.delete(table.name);
    try {
      await store.append(table.name, table.toRow(item));
    } finally {
      cache.delete(table.name);
    }
    return item;
  }

  async function patch<T>(table: Mapping<T>, matches: (item: T) => boolean, changes: Partial<NoInfer<T>>): Promise<T | undefined> {
    cache.delete(table.name);
    const rows = await store.read(table.name);
    const index = rows.findIndex((row) => text(row[0]) !== "" && matches(table.fromRow(row)));
    if (index === -1) return undefined;

    const updated = { ...table.fromRow(rows[index]!), ...changes };
    try {
      await store.update(table.name, index, table.toRow(updated));
    } finally {
      cache.delete(table.name);
    }
    return updated;
  }

  const now = () => new Date().toISOString();

  return {
    getUsers: () => all(users),
    getUserById: async (id: string) => (await all(users)).find((u) => u.id === id),
    getUserByDiscordId: async (discordId: string) =>
      (await all(users)).find((u) => u.discordId === discordId),
    createUser: (data: Pick<User, "username" | "discordId">) =>
      insert(users, { ...data, id: randomUUID(), role: Role.USER, suspended: false }),
    updateUser: (id: string, changes: Partial<Omit<User, "id">>) =>
      patch(users, (u) => u.id === id, changes),

    getListings: () => all(listings),
    getListingById: async (id: string) => (await all(listings)).find((l) => l.id === id),
    createListing: (data: Omit<Listing, "id" | "status" | "updatedAt">) =>
      insert(listings, { ...data, id: randomUUID(), status: Status.AVAILABLE, updatedAt: now() }),
    updateListing: (id: string, changes: Partial<Omit<Listing, "id" | "sellerId" | "updatedAt">>) =>
      patch(listings, (l) => l.id === id, { ...changes, updatedAt: now() }),

    createSession: (session: Session) => insert(sessions, session),
    getValidSession: async (token: string) =>
      (await all(sessions)).find((s) => s.token === token && isLive(s)),
    hasActiveSession: async (userId: string) =>
      (await all(sessions)).some((s) => s.userId === userId && isLive(s)),
    revokeSession: (token: string) =>
      patch(sessions, (s) => s.token === token, { expiresAt: new Date(0).toISOString() }),
    revokeSessions: async (userId: string) => {
      const active = (s: Session) => s.userId === userId && isLive(s);
      while (await patch(sessions, active, { expiresAt: new Date(0).toISOString() }));
    },
  };
}

export type Database = ReturnType<typeof createDatabase>;

export const db = createDatabase(googleSheetStore);
