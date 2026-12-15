import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';

import { MenuApi } from './menu_api';
import { BasketLine, MenuItem, Order, OrderRequest } from './items';

@Component({
  selector: 'app-menu',
  imports: [CurrencyPipe, ReactiveFormsModule],
  templateUrl: './menu.html',
})
export class Menu implements OnInit {
  private readonly api = inject(MenuApi);
  private readonly forms = inject(FormBuilder);

  // A signal holds a value. When the value changes, Angular updates the page.
  // State shown by the template: the drinks, a loading flag and any error.
  protected readonly products = signal<MenuItem[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  // Which drink's choices are open, and any error with them.
  protected readonly selectedId = signal<number | null>(null);
  protected readonly selectedProduct = computed(() =>
    this.products().find((product) => product.id === this.selectedId()),
  );
  protected readonly drinkError = signal('');

  // The drinks chosen so far, their total, any error and the placed order.
  protected readonly basket = signal<BasketLine[]>([]);
  // computed works the total out again whenever the basket changes,
  // and reduce adds up the price of every line.
  protected readonly basketTotal = computed(() =>
    this.basket().reduce((total, line) => total + line.total_cents, 0),
  );
  protected readonly basketError = signal('');
  protected readonly placedOrder = signal<Order | null>(null);

  protected readonly orderForm = this.forms.nonNullable.group({
    size: ['small'],
    milk: ['whole'],
    extraShot: [false],
    vanilla: [false],
    caramel: [false],
    quantity: [1],
  });

  protected readonly basketForm = this.forms.nonNullable.group({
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
    this.drinkError.set('');
    this.placedOrder.set(null);
  }

  // The server checks the drink with cafe_rules and sends back its price.
  protected addToBasket(product: MenuItem): void {
    const item = this.buildOrder(product);
    this.api.priceOrder(item).subscribe({
      next: (quote) => {
        const line = { name: product.name, total_cents: quote.total_cents, item };
        // Make a new list with the old lines and the new one on the end.
        this.basket.update((lines) => [...lines, line]);
        this.selectedId.set(null); // close the choices
      },
      error: (response: HttpErrorResponse) => this.drinkError.set(this.errorMessage(response)),
    });
  }

  protected removeFromBasket(line: BasketLine): void {
    // Keep every line except the one being removed.
    this.basket.update((lines) => lines.filter((other) => other !== line));
  }

  protected placeOrder(): void {
    const name = this.basketForm.getRawValue().customerName.trim();
    if (!name) {
      this.basketError.set('Please enter your name.');
      return;
    }
    const items = this.basket().map((line) => line.item);
    this.api.placeOrder({ customer_name: name, items }).subscribe({
      next: (order) => {
        this.placedOrder.set(order);
        this.basket.set([]);
        this.basketForm.reset();
        this.basketError.set('');
      },
      error: (response: HttpErrorResponse) => this.basketError.set(this.errorMessage(response)),
    });
  }

  // Turn the form into the drink the API expects.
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

  // The API sends a 400 error with a reason if the drink is invalid, otherwise a generic message.
  private errorMessage(response: HttpErrorResponse): string {
    return response.status === 400 ? response.error.detail : 'Please check your choices.';
  }
}
