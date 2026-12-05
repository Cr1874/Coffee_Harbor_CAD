import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { Auth } from '../auth/auth';
import { MenuItem } from '../menu/items';
import { MenuApi } from '../menu/menu_api';

const SAVE_ERROR = 'Could not save the change. Please try again.';

@Component({
  selector: 'app-staff',
  imports: [CurrencyPipe, ReactiveFormsModule],
  templateUrl: './staff.html',
  styleUrl: './staff.css',
})
export class Staff implements OnInit {
  protected readonly auth = inject(Auth);
  private readonly api = inject(MenuApi);
  private readonly forms = inject(FormBuilder);

  protected readonly products = signal<MenuItem[]>([]);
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
      next: (created) => {
        this.error.set('');
        this.products.update((list) => [...list, created]);
        this.addForm.reset();
      },
      error: () => this.error.set(SAVE_ERROR),
    });
  }

  protected toggleAvailable(product: MenuItem): void {
    this.api.updateProduct(product.id, { available: !product.available }).subscribe({
      next: (updated) => {
        this.error.set('');
        // Swap the old product for the updated one, keeping the list order.
        this.products.update((list) => list.map((p) => (p.id === updated.id ? updated : p)));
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
        this.products.update((list) => list.filter((p) => p.id !== product.id));
      },
      error: () => this.error.set(SAVE_ERROR),
    });
  }

  private loadProducts(): void {
    this.api.getProducts().subscribe({
      next: (products) => this.products.set(products),
      error: () => this.error.set('Could not load the products. Please refresh.'),
    });
  }
}
