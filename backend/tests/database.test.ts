import { test } from "node:test";
import assert from "node:assert/strict";
import { createDatabase } from "../src/services/database.ts";
import { Category, Condition, Status } from "../src/models/index.ts";
import { fakeStore } from "./fakeStore.ts";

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

test("Users : la suspension persiste sans modifier les autres champs", async () => {
  const store = fakeStore({ Users: [["1", "Alice", "USER", "d1"], ["2", "Bob", "USER", "d2", false]] });
  const db = createDatabase(store);

  await db.updateUser("1", { suspended: true });

  assert.deepEqual(await store.read("Users"), [
    ["1", "Alice", "USER", "d1", true],
    ["2", "Bob", "USER", "d2", false],
  ]);
});

test("les lectures sont groupées quelques secondes et une écriture vide le cache", async () => {
  const store = fakeStore({ Users: [["u1", "alice", "USER", "d1", false]] });
  let reads = 0;
  const read = store.read;
  store.read = (table) => (reads++, read(table));
  const db = createDatabase(store, 60_000);

  await Promise.all([db.getUsers(), db.getUserById("u1"), db.getUsers()]);
  assert.equal(reads, 1);

  await db.updateUser("u1", { suspended: true });
  assert.equal((await db.getUserById("u1"))?.suspended, true);
});
