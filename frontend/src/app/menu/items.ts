export interface MenuItem {
  id: number;
  name: string;
  base_price_cents: number;
  available: boolean;
}

// What staff send to add a product: the database picks the id.
export type NewMenuItem = Omit<MenuItem, 'id'>;

// What the customer sends to get a price; cafe_rules on the server checks it.
export interface OrderRequest {
  product_id: number;
  size: string;
  milk: string;
  extras: string[];
  quantity: number;
}
