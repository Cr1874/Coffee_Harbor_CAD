import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';

import { MenuItem, NewMenuItem, NewOrder, Order, OrderRequest } from './items';

@Injectable({ providedIn: 'root' })
export class MenuApi {
  private readonly http = inject(HttpClient);

  getProducts(): Observable<MenuItem[]> {
    return this.http.get<MenuItem[]>('/api/products');
  }

  // No login needed: anyone can ask for a price.
  priceOrder(order: OrderRequest): Observable<{ total_cents: number }> {
    return this.http.post<{ total_cents: number }>('/api/orders/quote', order);
  }

  placeOrder(order: NewOrder): Observable<Order> {
    return this.http.post<Order>('/api/orders', order);
  }

  // The ones below need a staff login; the auth interceptor adds the token.
  getOrders(): Observable<Order[]> {
    return this.http.get<Order[]>('/api/orders');
  }

  deleteOrder(id: number): Observable<void> {
    return this.http.delete<void>(`/api/orders/${id}`);
  }

  createProduct(item: NewMenuItem): Observable<MenuItem> {
    return this.http.post<MenuItem>('/api/products', item);
  }

  updateProduct(id: number, changes: Partial<NewMenuItem>): Observable<MenuItem> {
    return this.http.patch<MenuItem>(`/api/products/${id}`, changes);
  }

  archiveProduct(id: number): Observable<void> {
    return this.http.delete<void>(`/api/products/${id}`);
  }
}
