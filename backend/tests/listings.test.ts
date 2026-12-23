import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { markSold, publish, sellableListings } from "../src/bot/actions.ts";
import { createDatabase } from "../src/services/database.ts";
import { editListing } from "../src/services/listings.ts";
import { fakeStore } from "./fakeStore.ts";

const later = new Date(Date.now() + 60_000).toISOString();
const input = { title: "Annales", category: "Livre", price: 10, condition: "Neuf", description: "" };

let db: ReturnType<typeof createDatabase>;

beforeEach(() => {
  process.env.MAX_PRICE = "100";
  process.env.MAX_ACTIVE_LISTINGS = "1";
  db = createDatabase(fakeStore({
    Users: [["1", "alice", "USER", "d1"], ["2", "bob", "USER", "d2"], ["3", "eve", "USER", "d3"]],
    Sessions: [["a", "1", later], ["b", "2", later], ["c", "3", new Date(0).toISOString()]],
  }));
});

test("le bot refuse une session expirée, révoquée ou absente", async () => {
  await assert.rejects(publish(db, "d3", input), /expirée/);
  await assert.rejects(publish(db, "inconnu", input), /expirée/);
  await db.revokeSessions("1");
  await assert.rejects(publish(db, "d1", input), /expirée/);
});

test("publier puis marquer vendu, uniquement ses propres annonces", async () => {
  await publish(db, "d1", input);
  const [choice] = await sellableListings(db, "d1", "ann");

  await assert.rejects(markSold(db, "d2", choice!.value), /introuvable/);
  await markSold(db, "d1", choice!.value);

  assert.equal((await db.getListings())[0]!.status, "Vendu");
});

test("plafond de prix et nombre d'annonces actives", async () => {
  await assert.rejects(publish(db, "d1", { ...input, price: 101 }), /Prix maximum/);
  await publish(db, "d1", input);
  await assert.rejects(publish(db, "d1", input), /Maximum 1/);
});

test("on ne peut ni changer le vendeur ni retirer par la modification", async () => {
  await publish(db, "d1", input);
  const user = (await db.getUserById("1"))!;
  const { id } = (await db.getListings())[0]!;

  const updated = await editListing(db, user, id, { title: "Nouveau", sellerId: "2" });
  assert.equal(updated.sellerId, "1");
  await assert.rejects(editListing(db, user, id, { status: "Retiré" }), /Statut/);
});
