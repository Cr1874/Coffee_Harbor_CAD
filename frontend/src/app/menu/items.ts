export interface MenuItem {
  id: number;
  name: string;
  base_price_cents: number;
  available: boolean;
}

// What staff send to add a product: the database picks the id.
export type NewMenuItem = Omit<MenuItem, 'id'>;
