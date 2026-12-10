import type { Request, RequestHandler } from "express";
import { Role } from "../models/index.ts";
import type { Database } from "../services/database.ts";
import { findSessionUser } from "../services/session.ts";

export const SESSION_COOKIE = "session";

export function readCookie(request: Request, name: string): string | undefined {
  const pairs = request.headers.cookie?.split("; ") ?? [];
  return pairs.find((pair) => pair.startsWith(`${name}=`))?.slice(name.length + 1);
}

export function requireAuth(db: Database): RequestHandler {
  return async (request, response, next) => {
    const token = readCookie(request, SESSION_COOKIE);
    const user = token ? await findSessionUser(db, token) : undefined;

    if (!user) {
      response.status(401).json({ error: "Non connecté ou session expirée" });
      return;
    }
    response.locals.user = user;
    next();
  };
}

export const requireAdmin: RequestHandler = (_request, response, next) => {
  if (response.locals.user.role !== Role.ADMIN) {
    response.status(403).json({ error: "Réservé aux administrateurs" });
    return;
  }
  next();
};
