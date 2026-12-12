// What staff send to add a product.
export interface NewMenuItem {
  name: string;
  base_price_cents: number;
  available: boolean;
}

export interface MenuItem extends NewMenuItem {
  id: number;
}

// One drink, as chosen by the customer; cafe_rules on the server checks it.
export interface OrderRequest {
  product_id: number;
  size: string;
  milk: string;
  extras: string[];
  quantity: number;
}

// A drink in the basket, with its name and price to show on the page.
export interface BasketLine {
  name: string;
  total_cents: number;
  item: OrderRequest;
}

export interface NewOrder {
  customer_name: string;
  items: OrderRequest[];
}

export interface Order extends NewOrder {
  id: number;
  total_cents: number;
}
