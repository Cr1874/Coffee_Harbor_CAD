import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { expect, it, vi } from 'vitest';

import { Auth } from '../auth/auth';
import { MenuApi } from '../menu/menu_api';
import { Staff } from './staff';

// Tests for the staff page, using a pretend login and a pretend API.

const latte = { id: 1, name: 'Latte', base_price_cents: 350, available: true };
const order = {
  id: 12, customer_name: 'Aoife', total_cents: 880,
  items: [{ product_id: 1, size: 'large', milk: 'oat', extras: [], quantity: 2 }],
};

// A fake Auth service that pretends to log in and out.

function fakeAuth(startLoggedIn: boolean) {
  const loggedIn = signal(startLoggedIn);
  const login = vi.fn(() => {
    loggedIn.set(true);
    return of({});
  });
  return { loggedIn, login };
}

// A fake MenuApi service that pretends to return products and orders.
// vi.fn is a pretend function that remembers how it was called.

function fakeApi() {
  return {
    getProducts: () => of([latte]),
    getOrders: () => of([order]),
    createProduct: vi.fn(() => of(latte)),
    updateProduct: vi.fn(() => of(latte)),
  };
}

async function showStaff(auth: object, api: object) {
  TestBed.configureTestingModule({
    imports: [Staff],
    providers: [
      { provide: Auth, useValue: auth },
      { provide: MenuApi, useValue: api },
    ],
  });
  const fixture = TestBed.createComponent(Staff);
  await fixture.whenStable();
  return fixture;
}

// Type into a box, like a user would.
function fill(page: HTMLElement, selector: string, value: string) {
  const input = page.querySelector(selector) as HTMLInputElement;
  input.value = value;
  // dispatchEvent tells Angular the value has changed.
  input.dispatchEvent(new Event('input'));
}

it('logs in and shows the products', async () => {
  const auth = fakeAuth(false);
  const fixture = await showStaff(auth, fakeApi());
  const page = fixture.nativeElement;

  fill(page, '#email', 'staff@harbour.ie');
  fill(page, '#password', 'correct-horse');
  page.querySelector('form.login button').click();
  await fixture.whenStable();

  expect(auth.login).toHaveBeenCalledWith('staff@harbour.ie', 'correct-horse');
  expect(page.textContent).toContain('Latte');
});

it('shows an error when login fails', async () => {
  const auth = fakeAuth(false);
  auth.login.mockReturnValue(throwError(() => new Error()));
  const fixture = await showStaff(auth, fakeApi());
  const page = fixture.nativeElement;

  fill(page, '#email', 'staff@harbour.ie');
  fill(page, '#password', 'wrong-horse');
  page.querySelector('form.login button').click();
  await fixture.whenStable();

  expect(page.textContent).toContain('Incorrect email or password');
});

it('lists the customer orders', async () => {
  const fixture = await showStaff(fakeAuth(true), fakeApi());
  const page = fixture.nativeElement;

  expect(page.textContent).toContain('Aoife');
  expect(page.textContent).toContain('2 × large Latte');
  expect(page.textContent).toContain('€8.80');
});

it('adds a product with the price in cents', async () => {
  const api = fakeApi();
  const fixture = await showStaff(fakeAuth(true), api);
  const page = fixture.nativeElement;

  fill(page, '#new-name', 'Flat White');
  fill(page, '#new-price', '3.70');
  page.querySelector('form.add-product button').click();

  expect(api.createProduct).toHaveBeenCalledWith({
    name: 'Flat White', base_price_cents: 370, available: true,
  });
});

it('rejects a negative price', async () => {
  const api = fakeApi();
  const fixture = await showStaff(fakeAuth(true), api);
  const page = fixture.nativeElement;

  fill(page, '#new-name', 'Mocha');
  fill(page, '#new-price', '-1');
  page.querySelector('form.add-product button').click();

  expect(api.createProduct).not.toHaveBeenCalled();
});

it('switches a product to unavailable', async () => {
  const api = fakeApi();
  const fixture = await showStaff(fakeAuth(true), api);

  fixture.nativeElement.querySelector('button.toggle').click();

  expect(api.updateProduct).toHaveBeenCalledWith(1, { available: false });
});
