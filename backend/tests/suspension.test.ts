import { test } from "node:test";
import assert from "node:assert/strict";
import { createDatabase } from "../src/services/database.ts";
import { editListing, ownListings, publishListing, removeOwnListing } from "../src/services/listings.ts";
import { fakeStore } from "./fakeStore.ts";

test("un vendeur suspendu ne peut ni publier ni modifier, mais peut consulter et retirer ses annonces", async () => {
  process.env.MAX_PRICE = "100";
  process.env.MAX_ACTIVE_LISTINGS = "5";

  const db = createDatabase(fakeStore({
    Users: [["u1", "Bob", "USER", "d1", true]],
    Listings: [["a1", "Livre", "Annales", "", 10, "Neuf", "Disponible", "u1", ""]],
  }));

  const bob = await db.getUserById("u1");
  assert.ok(bob);

  await assert.rejects(
    publishListing(db, bob, {
      category: "Livre",
      title: "Calculatrice",
      description: "",
      price: 15,
      condition: "Neuf",
    }),
    /suspendu/,
  );

  await assert.rejects(
    editListing(db, bob, "a1", { price: 12 }),
    /suspendu/,
  );

  const annonces = await ownListings(db, bob);
  assert.equal(annonces.length, 1);

  await removeOwnListing(db, bob, "a1");
  const updated = await db.getListingById("a1");
  assert.equal(updated?.status, "Retiré");
});
