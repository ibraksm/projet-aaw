import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import express from "express";
import { createAuthRouter } from "../src/routes/auth.ts";
import { createDatabase } from "../src/services/database.ts";
import type { Cell } from "../src/services/spreadsheet.ts";
import { fakeStore } from "./fakeStore.ts";

const tables: Record<string, Cell[][]> = {};
const db = createDatabase(fakeStore(tables));
const app = express().use(express.json()).use("/api/auth", createAuthRouter(db));

let server: Server;
let base: string;
const realFetch = globalThis.fetch;

before(() => {
  process.env.DISCORD_CLIENT_ID = "id-test";
  process.env.DISCORD_CLIENT_SECRET = "secret-test";
  process.env.DISCORD_REDIRECT_URI = "http://localhost:5173/auth/callback";

  // Faux Discord ; les appels vers notre serveur passent normalement
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    if (url.endsWith("/oauth2/token")) return Response.json({ access_token: "acces" });
    if (url.endsWith("/users/@me")) return Response.json({ id: "123456789012345678", username: "alice" });
    return realFetch(input, init);
  };

  server = app.listen(0);
  base = `http://localhost:${(server.address() as AddressInfo).port}/api/auth`;
});

after(() => {
  globalThis.fetch = realFetch;
  server.close();
});

const cookie = (response: Response, name: string) =>
  response.headers.getSetCookie().find((c) => c.startsWith(`${name}=`))!.split(";")[0]!;

async function logIn() {
  const start = await fetch(`${base}/discord`, { redirect: "manual" });
  const state = new URL(start.headers.get("location")!).searchParams.get("state");
  return fetch(`${base}/discord/callback`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie(start, "oauth_state") },
    body: JSON.stringify({ code: "code", state }),
  });
}

test("connexion, accès protégé puis déconnexion", async () => {
  const login = await logIn();
  assert.equal(login.status, 200);
  const session = cookie(login, "session");

  const me = await fetch(`${base}/me`, { headers: { Cookie: session } });
  assert.equal((await me.json() as { username: string }).username, "alice");
  assert.notEqual(tables.Sessions![0]![0], session.slice("session=".length), "token stocké en clair");

  await fetch(`${base}/logout`, { method: "POST", headers: { Cookie: session } });
  assert.equal((await fetch(`${base}/me`, { headers: { Cookie: session } })).status, 401);
});

test("une seconde connexion ne recrée pas l'utilisateur", async () => {
  await logIn();
  assert.equal((await db.getUsers()).length, 1);
});

test("une session expirée est refusée", async () => {
  const session = cookie(await logIn(), "session");
  tables.Sessions!.at(-1)![2] = new Date(0).toISOString();
  assert.equal((await fetch(`${base}/me`, { headers: { Cookie: session } })).status, 401);
});

test("un state qui ne correspond pas est refusé", async () => {
  const response = await fetch(`${base}/discord/callback`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: "oauth_state=attendu" },
    body: JSON.stringify({ code: "code", state: "autre" }),
  });
  assert.equal(response.status, 400);
});
