import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import express from "express";
import { createAdminRouter } from "../src/routes/admin.ts";
import { createDatabase } from "../src/services/database.ts";
import { ownListings } from "../src/services/listings.ts";
import { openSession } from "../src/services/session.ts";
import { fakeStore } from "./fakeStore.ts";

const db = createDatabase(fakeStore({
  Users: [["a", "admin", "ADMIN", "d1"], ["u", "user", "USER", "d2"]],
  Listings: [["l", "Livre", "Annales", "", 10, "Neuf", "Disponible", "u", ""]],
}));

let server: Server;
let base: string;
let admin: string;
let user: string;

before(async () => {
  admin = await openSession(db, "a");
  user = await openSession(db, "u");
  server = express().use(express.json()).use("/api/admin", createAdminRouter(db)).listen(0);
  base = `http://localhost:${(server.address() as AddressInfo).port}/api/admin`;
});

after(() => void server.close());

const call = (token: string, method: string, path: string, body?: object) =>
  fetch(base + path, {
    method,
    headers: { Cookie: `session=${token}`, "Content-Type": "application/json" },
    ...(body && { body: JSON.stringify(body) }),
  });

test("réservé aux administrateurs connectés", async () => {
  assert.equal((await call("inconnu", "GET", "/users")).status, 401);
  assert.equal((await call(user, "DELETE", "/annonces/l")).status, 403);
  assert.equal((await db.getListingById("l"))!.status, "Disponible");
});

test("l'admin modifie puis retire l'annonce d'un autre", async () => {
  assert.equal((await call(admin, "PATCH", "/annonces/l", { title: "Corrigé" })).status, 200);
  assert.equal((await call(admin, "DELETE", "/annonces/l")).status, 200);

  const listing = (await db.getListingById("l"))!;
  assert.deepEqual([listing.title, listing.status, listing.sellerId], ["Corrigé", "Retiré", "u"]);
  assert.deepEqual(await ownListings(db, (await db.getUserById("u"))!), []);
  assert.equal((await call(admin, "DELETE", "/annonces/absente")).status, 404);
});

test("l'admin déconnecte un utilisateur", async () => {
  assert.equal((await call(admin, "POST", "/users/u/logout")).status, 204);
  assert.equal(await db.hasActiveSession("u"), false);
  assert.equal(await db.hasActiveSession("a"), true);
  assert.equal((await call(user, "GET", "/users")).status, 401);
});
