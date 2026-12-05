import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';

import { MenuItem, NewMenuItem } from './items';

@Injectable({ providedIn: 'root' })
export class MenuApi {
  private readonly http = inject(HttpClient);

  getProducts(): Observable<MenuItem[]> {
    return this.http.get<MenuItem[]>('/api/products');
  }

  // The three below need a staff login; the auth interceptor adds the token.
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
