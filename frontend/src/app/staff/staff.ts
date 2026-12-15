import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { Auth } from '../auth/auth';
import { MenuItem, Order } from '../menu/items';
import { MenuApi } from '../menu/menu_api';

const SAVE_ERROR = 'Could not save the change. Please try again.';

@Component({
  selector: 'app-staff',
  imports: [CurrencyPipe, ReactiveFormsModule],
  templateUrl: './staff.html',
})
export class Staff implements OnInit {
  protected readonly auth = inject(Auth);
  private readonly api = inject(MenuApi);
  private readonly forms = inject(FormBuilder);

  protected readonly products = signal<MenuItem[]>([]);
  protected readonly orders = signal<Order[]>([]);
  protected readonly loginError = signal('');
  protected readonly error = signal('');

  protected readonly loginForm = this.forms.nonNullable.group({
    email: ['', Validators.required],
    password: ['', Validators.required],
  });

  // Staff type the price in euros; the API stores whole cents.
  protected readonly addForm = this.forms.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    price: this.forms.control<number | null>(null, [Validators.required, Validators.min(0)]),
    available: [true],
  });

  ngOnInit(): void {
    if (this.auth.loggedIn()) {
      this.loadProducts();
      this.loadOrders();
    }
  }

  protected logIn(): void {
    if (this.loginForm.invalid) {
      this.loginError.set('Enter your email and password.');
      return;
    }
    const { email, password } = this.loginForm.getRawValue();
    this.auth.login(email, password).subscribe({
      next: () => {
        this.loginError.set('');
        this.loginForm.reset();
        this.loadProducts();
        this.loadOrders();
      },
      error: () => this.loginError.set('Incorrect email or password.'),
    });
  }

  protected addProduct(): void {
    const { name, price, available } = this.addForm.getRawValue();
    if (this.addForm.invalid || price === null || !name.trim()) {
      this.error.set('Enter a name and a price of €0.00 or more.');
      return;
    }
    const newItem = { name: name.trim(), base_price_cents: Math.round(price * 100), available };
    this.api.createProduct(newItem).subscribe({
      next: () => {
        this.error.set('');
        this.addForm.reset();
        this.loadProducts();
      },
      error: () => this.error.set(SAVE_ERROR),
    });
  }

  protected toggleAvailable(product: MenuItem): void {
    this.api.updateProduct(product.id, { available: !product.available }).subscribe({
      next: () => {
        this.error.set('');
        this.loadProducts();
      },
      error: () => this.error.set(SAVE_ERROR),
    });
  }

  protected archive(product: MenuItem): void {
    if (!confirm(`Archive ${product.name}? It will be hidden from the menu.`)) {
      return;
    }
    this.api.archiveProduct(product.id).subscribe({
      next: () => {
        this.error.set('');
        this.loadProducts();
      },
      error: () => this.error.set(SAVE_ERROR),
    });
  }

  protected loadOrders(): void {
    this.api.getOrders().subscribe({
      next: (orders) => this.orders.set(orders),
      error: () => this.error.set('Could not load the orders. Please refresh.'),
    });
  }

  protected deleteOrder(order: Order): void {
    if (!confirm(`Delete order #${order.id}? This cannot be undone.`)) {
      return;
    }
    this.api.deleteOrder(order.id).subscribe({
      next: () => {
        this.error.set('');
        this.loadOrders();
      },
      error: () => this.error.set('Could not delete the order. Please refresh.'),
    });
  }

  // Orders only store the drink's id, so look up its name.
  protected drinkName(id: number): string {
    const product = this.products().find((p) => p.id === id);
    return product ? product.name : 'Archived drink';
  }

  // Also called after every change, so the page shows what the database has.
  private loadProducts(): void {
    this.api.getProducts().subscribe({
      next: (products) => this.products.set(products),
      error: () => this.error.set('Could not load the products. Please refresh.'),
    });
  }
}
