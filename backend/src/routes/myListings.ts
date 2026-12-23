import { Router } from "express";
import { requireAuth } from "../middleware/auth.ts";
import type { Database } from "../services/database.ts";
import { editListing, ListingError, ownListings, publishListing, removeOwnListing } from "../services/listings.ts";

export function createMyListingsRouter(db: Database) {
  const router = Router();
  router.use(requireAuth(db));

  router.get("/", async (_request, response) => {
    response.json(await ownListings(db, response.locals.user));
  });

  router.post("/", async (request, response) => {
    try {
      response.status(201).json(await publishListing(db, response.locals.user, request.body ?? {}));
    } catch (error) {
      if (!(error instanceof ListingError)) throw error;
      response.status(error.status).json({ error: error.message });
    }
  });

  router.delete("/:id", async (request, response) => {
    try {
      await removeOwnListing(db, response.locals.user, request.params.id);
      response.status(204).end();
    } catch (error) {
      if (!(error instanceof ListingError)) throw error;
      response.status(error.status).json({ error: error.message });
    }
  });

  router.patch("/:id", async (request, response) => {
    try {
      response.json(await editListing(db, response.locals.user, request.params.id, request.body ?? {}));
    } catch (error) {
      if (!(error instanceof ListingError)) throw error;
      response.status(error.status).json({ error: error.message });
    }
  });

  return router;
}
