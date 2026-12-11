import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';

import { MenuApi } from './menu_api';
import { MenuItem, Order, OrderRequest } from './items';

@Component({
  selector: 'app-menu',
  imports: [CurrencyPipe, ReactiveFormsModule],
  templateUrl: './menu.html',
  styleUrl: './menu.css',
})
export class Menu implements OnInit {
  private readonly api = inject(MenuApi);
  private readonly forms = inject(FormBuilder);

  // State shown by the template: the drinks, a loading flag and any error.
  protected readonly products = signal<MenuItem[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  // Which drink's choices are open, its price, any order error and the placed order.
  protected readonly selectedId = signal<number | null>(null);
  protected readonly totalCents = signal<number | null>(null);
  protected readonly orderError = signal('');
  protected readonly placedOrder = signal<Order | null>(null);

  protected readonly orderForm = this.forms.nonNullable.group({
    size: ['small'],
    milk: ['whole'],
    extraShot: [false],
    vanilla: [false],
    caramel: [false],
    quantity: [1],
    customerName: [''],
  });

  ngOnInit(): void {
    this.loadMenu();
  }

  protected loadMenu(): void {
    this.loading.set(true);
    this.error.set('');

    this.api.getProducts().subscribe({
      next: (products) => {
        this.products.set(products);
        this.loading.set(false);
      },
      error: () => {
        this.products.set([]);
        this.error.set('We could not load the menu. Please try again.');
        this.loading.set(false);
      },
    });
  }

  protected customise(product: MenuItem): void {
    this.selectedId.set(product.id);
    this.orderForm.reset();
    this.totalCents.set(null);
    this.orderError.set('');
    this.placedOrder.set(null);
  }

  // The server checks the order with cafe_rules and sends back the total.
  protected getPrice(product: MenuItem): void {
    this.api.priceOrder(this.buildOrder(product)).subscribe({
      next: (quote) => {
        this.totalCents.set(quote.total_cents);
        this.orderError.set('');
      },
      error: (response: HttpErrorResponse) => this.showOrderError(response),
    });
  }

  protected placeOrder(product: MenuItem): void {
    const name = this.orderForm.getRawValue().customerName.trim();
    if (!name) {
      this.orderError.set('Please enter your name.');
      return;
    }
    this.api.placeOrder({ ...this.buildOrder(product), customer_name: name }).subscribe({
      next: (order) => {
        this.placedOrder.set(order);
        this.selectedId.set(null); // close the choices
      },
      error: (response: HttpErrorResponse) => this.showOrderError(response),
    });
  }

  // Turn the form into the order the API expects.
  private buildOrder(product: MenuItem): OrderRequest {
    const form = this.orderForm.getRawValue();
    const extras = [];
    if (form.extraShot) extras.push('extra_shot');
    if (form.vanilla) extras.push('vanilla_syrup');
    if (form.caramel) extras.push('caramel_syrup');

    return {
      product_id: product.id,
      size: form.size,
      milk: form.milk,
      extras,
      quantity: form.quantity,
    };
  }

  private showOrderError(response: HttpErrorResponse): void {
    this.totalCents.set(null);
    // 400 means the API rejected the order, and its reason is in detail.
    this.orderError.set(
      response.status === 400 ? response.error.detail : 'Please check your choices.',
    );
  }
}
