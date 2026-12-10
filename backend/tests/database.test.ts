import { test } from "node:test";
import assert from "node:assert/strict";
import { createDatabase } from "../src/services/database";
import type { Cell, SheetStore } from "../src/services/spreadsheet";
import { Category, Condition, Status } from "../src/models";

function fakeStore(tables: Record<string, Cell[][]> = {}): SheetStore {
  const rows = (table: string) => (tables[table] ??= []);
  return {
    read: async (table) => rows(table).map((row) => [...row]),
    append: async (table, row) => void rows(table).push(row),
    update: async (table, index, row) => void (rows(table)[index] = row),
  };
}

test("Users : une ligne sans les nouvelles colonnes reste lisible", async () => {
  const db = createDatabase(fakeStore({ Users: [[0, "alice", "ADMIN"]] }));

  assert.deepEqual(await db.getUsers(), [
    { id: "0", username: "alice", role: "ADMIN", discordId: "", suspended: false },
  ]);
});

test("Listings : création puis modification de la bonne ligne, après une ligne vide", async () => {
  const db = createDatabase(fakeStore({ Listings: [[]] }));
  const created = await db.createListing({
    category: Category.BOOKS,
    title: "Annales",
    description: "",
    price: 20,
    condition: Condition.NEW,
    sellerId: "0",
  });

  await db.updateListing(created.id, { status: Status.SOLD });

  const listings = await db.getListings();
  assert.equal(listings.length, 1);
  assert.equal(listings[0]?.status, Status.SOLD);
  assert.equal(listings[0]?.price, 20);
});

test("Sessions : les tokens expirés ou révoqués sont refusés", async () => {
  const db = createDatabase(fakeStore());
  const later = new Date(Date.now() + 60_000).toISOString();
  await db.createSession({ token: "vieux", userId: "1", expiresAt: new Date(0).toISOString() });
  await db.createSession({ token: "a", userId: "1", expiresAt: later });
  await db.createSession({ token: "b", userId: "1", expiresAt: later });
  await db.createSession({ token: "autre", userId: "2", expiresAt: later });

  assert.equal(await db.getValidSession("vieux"), undefined);
  assert.ok(await db.getValidSession("a"));

  await db.revokeSessions("1");

  assert.equal(await db.getValidSession("a"), undefined);
  assert.equal(await db.getValidSession("b"), undefined);
  assert.ok(await db.getValidSession("autre"));
});
