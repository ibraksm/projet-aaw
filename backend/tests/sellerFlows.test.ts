import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import express from "express";
import { createBotRouter } from "../src/routes/bot.ts";
import { createAdminRouter } from "../src/routes/admin.ts";
import { createMyListingsRouter } from "../src/routes/myListings.ts";
import { createPublicListingsRouter } from "../src/routes/publicListings.ts";
import { publish } from "../src/bot/actions.ts";
import { createDatabase } from "../src/services/database.ts";
import { openSession } from "../src/services/session.ts";
import { fakeStore } from "./fakeStore.ts";

const db = createDatabase(fakeStore({
  Users: [["admin", "Admin", "ADMIN", "d1"], ["alice", "Alice", "USER", "d2"], ["bob", "Bob", "USER", "d3"]],
  Listings: [
    ["book", "Livre", "Annales", "", 15, "Neuf", "Vendu", "bob", ""],
    ["hidden", "Livre", "Brouillon", "", 15, "Neuf", "En pause", "bob", ""],
    ["chair", "Meuble", "Chaise", "", 15, "Neuf", "Disponible", "bob", ""],
    ["cheap", "Livre", "Roman", "", 5, "Neuf", "Vendu", "bob", ""],
  ],
}));
const input = { category: "Livre", title: "Manuel", description: "", price: 20, condition: "Neuf" };
let server: Server;
let base: string;
let admin: string;
let alice: string;

before(async () => {
  process.env.MAX_PRICE = "100";
  process.env.MAX_ACTIVE_LISTINGS = "1";
  process.env.BOT_API_TOKEN = "test-token";
  admin = await openSession(db, "admin");
  alice = await openSession(db, "alice");
  server = express().use(express.json())
    .use("/api/internal/bot", createBotRouter(db))
    .use("/api/annonces", createPublicListingsRouter(db))
    .use("/api/my/annonces", createMyListingsRouter(db))
    .use("/api/admin", createAdminRouter(db))
    .listen(0);
  base = `http://localhost:${(server.address() as AddressInfo).port}/api`;
});

after(() => void server.close());

const call = (path: string, method = "GET", token = "", body?: object) =>
  fetch(base + path, {
    method,
    headers: { Cookie: `session=${token}`, "Content-Type": "application/json" },
    ...(body && { body: JSON.stringify(body) }),
  });

test("le catalogue combine les filtres et masque les annonces en pause", async () => {
  const response = await call("/annonces?category=Livre&status=Vendu&minPrice=15&maxPrice=15");
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).map(({ id }: { id: string }) => id), ["book"]);
  const all = await call("/annonces");
  assert.equal((await all.json()).some(({ id }: { id: string }) => id === "hidden"), false);
  assert.equal((await call("/annonces?minPrice=20&maxPrice=10")).status, 400);
});

test("l'API applique les plafonds et seul le propriétaire peut retirer son annonce", async () => {
  const path = "/my/annonces";
  assert.equal((await call(path, "POST", "", input)).status, 401);
  assert.equal((await call(path, "POST", alice, { ...input, price: 101 })).status, 400);
  const created = await call(path, "POST", alice, { ...input, sellerId: "bob" });
  assert.equal(created.status, 201);
  const { id, sellerId } = await created.json();
  assert.equal(sellerId, "alice");
  assert.equal((await call(path, "POST", alice, input)).status, 400);
  assert.equal((await call(`${path}/chair`, "DELETE", alice)).status, 404);
  assert.equal((await call(`${path}/${id}`, "DELETE", alice)).status, 204);
  assert.equal((await db.getListingById(id))?.status, "Retiré");
});

test("seul un admin suspend un vendeur et bloque la publication sur le site et le bot", async () => {
  const path = "/admin/users/alice/suspension";
  assert.equal((await call(path, "PATCH", alice, { suspended: true })).status, 403);
  assert.equal((await call(path, "PATCH", admin, { suspended: "true" })).status, 400);
  assert.equal((await call(path, "PATCH", admin, { suspended: true })).status, 200);
  assert.equal((await call("/my/annonces", "POST", alice, input)).status, 403);
  await assert.rejects(publish(db, "d2", input), /suspendu/);
  assert.equal((await call(path, "PATCH", admin, { suspended: false })).status, 200);
  assert.equal((await call("/my/annonces", "POST", alice, input)).status, 201);
});

test("le site et le bot partagent le quota en cas de publication simultanée", async () => {
  const session = await openSession(db, "bob");
  const existing = (await db.getListings()).find((listing) => listing.id === "chair")!;
  await db.updateListing(existing.id, { status: "Vendu" });

  const botRequest = (token: string) => fetch(base + "/internal/bot/publish", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ discordId: "d3", listing: input }),
  });

  assert.equal((await botRequest("invalid")).status, 401);
  const responses = await Promise.all([call("/my/annonces", "POST", session, input), botRequest("test-token")]);
  assert.equal(responses.filter((response) => response.ok).length, 1);
  assert.equal(responses.filter((response) => response.status === 400).length, 1);
  assert.equal((await db.getListings()).filter((l) => l.sellerId === "bob" && l.status === "Disponible").length, 1);
});

test("GET /api/annonces/:id renvoie les détails avec le vendeur ou 404", async () => {
  const ok = await call("/annonces/chair");
  assert.equal(ok.status, 200);
  const body = await ok.json();
  assert.equal(body.title, "Chaise");
  assert.equal(body.sellerUsername, "Bob");
  assert.equal("sellerId" in body, false);

  const hidden = await call("/annonces/hidden");
  assert.equal(hidden.status, 404);

  const missing = await call("/annonces/inexistant");
  assert.equal(missing.status, 404);
});

test("GET /api/annonces/:id expose les annonces vendues, masque les autres et tolère un vendeur absent", async () => {
  assert.equal((await call("/annonces/book")).status, 200);

  for (const status of ["En pause", "Retiré"] as const) {
    const { id } = await db.createListing({ category: "Livre", title: status, description: "", price: 1, condition: "Neuf", sellerId: "bob" });
    await db.updateListing(id, { status });
    assert.equal((await call(`/annonces/${id}`)).status, 404, status);
  }

  const orphan = await db.createListing({ category: "Livre", title: "Orphelin", description: "", price: 1, condition: "Neuf", sellerId: "parti" });
  const body = await (await call(`/annonces/${orphan.id}`)).json();
  assert.equal(body.sellerUsername, "Inconnu");
});
