export const Role = {
  ADMIN: "ADMIN",
  USER: "USER"
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export const Category = {
  BOOKS: "Livre",
  FURNITURE: "Meuble",
  TECHNOLOGY: "Technologie"
} as const;
export type Category = (typeof Category)[keyof typeof Category];

export const Condition = {
  NEW: "Neuf",
  VERY_GOOD: "Très bon",
  GOOD: "Bon état",
  FAIR: "Satisfaisant",
  REFURBISHED: "Reconditionné",
  FOR_PARTS: "Pour pièces"
} as const;
export type Condition = (typeof Condition)[keyof typeof Condition];

export const Status = {
  AVAILABLE: "Disponible",
  SOLD: "Vendu",
  PAUSED: "En pause",
  REMOVED: "Retiré"
} as const;
export type Status = (typeof Status)[keyof typeof Status];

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
