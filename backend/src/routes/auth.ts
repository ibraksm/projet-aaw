import { randomBytes } from "node:crypto";
import { Router } from "express";
import type { CookieOptions } from "express";
import { readCookie, requireAuth, SESSION_COOKIE } from "../middleware/auth.ts";
import type { User } from "../models/index.ts";
import type { Database } from "../services/database.ts";
import { authorizeUrl, fetchDiscordUser } from "../services/discord.ts";
import { closeSession, openSession, SESSION_DURATION_MS } from "../services/session.ts";

const STATE_COOKIE = "oauth_state";

const cookieOptions = (): CookieOptions => ({
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.DISCORD_REDIRECT_URI?.startsWith("https://") ?? false,
});

const publicUser = ({ id, username, role }: User) => ({ id, username, role });

export function createAuthRouter(db: Database) {
  const router = Router();

  router.get("/discord", (_request, response) => {
    const state = randomBytes(16).toString("hex");
    response.cookie(STATE_COOKIE, state, { ...cookieOptions(), maxAge: 10 * 60 * 1000 });
    response.redirect(authorizeUrl(state));
  });

  router.post("/discord/callback", async (request, response) => {
    const { code, state } = request.body ?? {};

    if (typeof code !== "string" || !state || state !== readCookie(request, STATE_COOKIE)) {
      response.status(400).json({ error: "Demande de connexion invalide ou trop ancienne" });
      return;
    }
    response.clearCookie(STATE_COOKIE, cookieOptions());

    const profile = await fetchDiscordUser(code);
    if (!profile) {
      response.status(401).json({ error: "Discord a refusé la connexion" });
      return;
    }

    const user =
      (await db.getUserByDiscordId(profile.id)) ??
      (await db.createUser({ username: profile.username, discordId: profile.id }));

    const token = await openSession(db, user.id);
    response.cookie(SESSION_COOKIE, token, { ...cookieOptions(), maxAge: SESSION_DURATION_MS });
    response.json(publicUser(user));
  });

  router.get("/me", requireAuth(db), (_request, response) => {
    response.json(publicUser(response.locals.user));
  });

  router.post("/logout", async (request, response) => {
    const token = readCookie(request, SESSION_COOKIE);
    if (token) await closeSession(db, token);
    response.clearCookie(SESSION_COOKIE, cookieOptions());
    response.status(204).end();
  });

  return router;
}
