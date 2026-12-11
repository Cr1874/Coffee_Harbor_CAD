// What staff send to add a product.
export interface NewMenuItem {
  name: string;
  base_price_cents: number;
  available: boolean;
}

export interface MenuItem extends NewMenuItem {
  id: number;
}

// What the customer sends to get a price; cafe_rules on the server checks it.
export interface OrderRequest {
  product_id: number;
  size: string;
  milk: string;
  extras: string[];
  quantity: number;
}

export interface NewOrder extends OrderRequest {
  customer_name: string;
}

export interface Order extends NewOrder {
  id: number;
  total_cents: number;
}
