import { Router } from "express";
import type { Database } from "../services/database.ts";
import { filterListings, ListingError } from "../services/listings.ts";

export function createPublicListingsRouter(db: Database) {
  const router = Router();

  router.get("/", async (request, response) => {
    try {
      response.json(await filterListings(db, request.query));
    } catch (error) {
      if (!(error instanceof ListingError)) throw error;
      response.status(error.status).json({ error: error.message });
    }
  });

  return router;
}
