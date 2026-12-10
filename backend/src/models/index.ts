export enum Role {
  ADMIN = "ADMIN",
  USER = "USER"
}

export enum Category {
  BOOKS = "Livre",
  FURNITURE = "Meuble",
  TECHNOLOGY = "Technologie"
}

export enum Condition {
  NEW = "Neuf",
  VERY_GOOD = "Très bon",
  GOOD = "Bon état",
  FAIR = "Satisfaisant",
  REFURBISHED = "Reconditionné",
  FOR_PARTS = "Pour pièces"
}

export enum Status {
  AVAILABLE = "Disponible",
  SOLD = "Vendu",
  PAUSED = "En pause",
  REMOVED = "Retiré"
}

export interface User {
  id: string;
  username: string;
  role: Role;
  discordId: string;
  suspended: boolean;
}

export interface Listing {
  id: string;
  category: Category;
  title: string;
  description: string;
  price: number;
  condition: Condition;
  status: Status;
  sellerId: string;
  updatedAt: string;
}

export interface Session {
  token: string;
  userId: string;
  expiresAt: string;
}
