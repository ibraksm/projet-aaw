export const CATEGORIES = ['Livre', 'Meuble', 'Technologie'];
export const CONDITIONS = ['Neuf', 'Très bon', 'Bon état', 'Satisfaisant', 'Reconditionné', 'Pour pièces'];
export const STATUSES = ['Disponible', 'En pause', 'Vendu'];

export interface Listing {
  id: string;
  category: string;
  title: string;
  description: string;
  price: number;
  condition: string;
  status: string;
  updatedAt: string;
  sellerUsername?: string;
}