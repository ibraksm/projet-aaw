import { timingSafeEqual } from "node:crypto";
import { Router } from "express";
import type { Request, Response } from "express";
import { markSold, publish } from "../bot/actions.ts";
import type { Database } from "../services/database.ts";
import { ListingError } from "../services/listings.ts";

export function createBotRouter(db: Database) {
  const router = Router();
  router.use((request, response, next) => {
    const expected = process.env.BOT_API_TOKEN;
    const token = request.get("Authorization");
    if (expected && token) {
      const expectedBytes = Buffer.from(`Bearer ${expected}`);
      const tokenBytes = Buffer.from(token);
      if (tokenBytes.length === expectedBytes.length && timingSafeEqual(tokenBytes, expectedBytes)) {
        next();
        return;
      }
    }
    response.status(401).json({ error: "Bot non autorisé" });
  });

  async function reply(request: Request, response: Response, action: (discordId: string) => Promise<string>) {
    const discordId = request.body?.discordId;
    if (typeof discordId !== "string" || !discordId) {
      response.status(400).json({ error: "Compte Discord requis" });
      return;
    }
    try {
      response.json({ message: await action(discordId) });
    } catch (error) {
      if (!(error instanceof ListingError)) throw error;
      response.status(error.status).json({ error: error.message });
    }
  }

  router.post("/publish", (request, response) =>
    reply(request, response, (discordId) => publish(db, discordId, request.body.listing ?? {})),
  );
  router.post("/sold", (request, response) =>
    reply(request, response, (discordId) => markSold(db, discordId, request.body.listingId)),
  );

  return router;
}
