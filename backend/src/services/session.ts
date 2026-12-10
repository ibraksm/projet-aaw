import { createHash, randomBytes } from "node:crypto";
import type { Database } from "./database.ts";

export const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function openSession(db: Database, userId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS).toISOString();
  await db.createSession({ token: hash(token), userId, expiresAt });
  return token;
}

export async function findSessionUser(db: Database, token: string) {
  const session = await db.getValidSession(hash(token));
  return session && db.getUserById(session.userId);
}

export async function closeSession(db: Database, token: string) {
  await db.revokeSession(hash(token));
}
