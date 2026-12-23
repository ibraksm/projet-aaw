import { Router } from "express";
import type { Response } from "express";
import { requireAdmin, requireAuth } from "../middleware/auth.ts";
import { Status } from "../models/index.ts";
import type { Database } from "../services/database.ts";
import { adminEditListing, ListingError, setSellerSuspension } from "../services/listings.ts";

export function createAdminRouter(db: Database) {
  const router = Router();
  router.use(requireAuth(db), requireAdmin);

  async function edit(response: Response, id: string, changes: Record<string, unknown>) {
    try {
      response.json(await adminEditListing(db, id, changes));
    } catch (error) {
      if (!(error instanceof ListingError)) throw error;
      response.status(error.status).json({ error: error.message });
    }
  }

  router.get("/annonces", async (_request, response) => {
    response.json(await db.getListings());
  });

  router.patch("/annonces/:id", async (request, response) => {
    await edit(response, request.params.id, request.body ?? {});
  });

  router.delete("/annonces/:id", async (request, response) => {
    await edit(response, request.params.id, { status: Status.REMOVED });
  });

  router.get("/users", async (_request, response) => {
    const users = await db.getUsers();
    response.json(users.map(({ id, username, role, suspended }) => ({ id, username, role, suspended })));
  });

  router.patch("/users/:id/suspension", async (request, response) => {
    const { suspended } = request.body ?? {};
    if (typeof suspended !== "boolean") {
      response.status(400).json({ error: "Le champ suspended doit être un booléen" });
      return;
    }
    const user = await setSellerSuspension(db, request.params.id, suspended);
    if (!user) {
      response.status(404).json({ error: "Utilisateur introuvable" });
      return;
    }
    response.json({ id: user.id, username: user.username, role: user.role, suspended: user.suspended });
  });

  router.post("/users/:id/logout", async (request, response) => {
    if (!(await db.getUserById(request.params.id))) {
      response.status(404).json({ error: "Utilisateur introuvable" });
      return;
    }
    await db.revokeSessions(request.params.id);
    response.status(204).end();
  });

  return router;
}
