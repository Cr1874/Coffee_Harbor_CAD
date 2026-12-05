import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { afterEach, expect, it, vi } from 'vitest';

import { Auth } from '../auth/auth';
import { MenuItem } from '../menu/items';
import { MenuApi } from '../menu/menu_api';
import { Staff } from './staff';

// Tests for the staff page, using a pretend login and a pretend API.

const latte: MenuItem = { id: 1, name: 'Latte', base_price_cents: 350, available: true };

// Behaves like the real Auth: a successful login marks the user as logged in.
function fakeAuth(startLoggedIn: boolean) {
  const loggedIn = signal(startLoggedIn);
  return {
    loggedIn,
    login: vi.fn(() => {
      loggedIn.set(true);
      return of({ access_token: 'abc', token_type: 'bearer' });
    }),
    logout: vi.fn(),
  };
}

function fakeApi() {
  return {
    getProducts: vi.fn(() => of([latte])),
    createProduct: vi.fn((item: Omit<MenuItem, 'id'>) => of({ id: 4, ...item })),
    updateProduct: vi.fn((id: number, changes: Partial<MenuItem>) =>
      of({ ...latte, ...changes }),
    ),
    archiveProduct: vi.fn(() => of(undefined)),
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

function type(fixture: ComponentFixture<Staff>, selector: string, value: string) {
  const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

async function submit(fixture: ComponentFixture<Staff>, formSelector: string) {
  fixture.nativeElement.querySelector(formSelector).dispatchEvent(new Event('submit'));
  await fixture.whenStable();
}

function text(fixture: ComponentFixture<Staff>): string {
  return fixture.nativeElement.textContent;
}

afterEach(() => vi.restoreAllMocks());

// LOGGING IN

it('shows the login form when logged out', async () => {
  const fixture = await showStaff(fakeAuth(false), fakeApi());

  expect(fixture.nativeElement.querySelector('form.login')).not.toBeNull();
  expect(text(fixture)).not.toContain('Latte');
});

it('logs in with the typed email and password', async () => {
  const auth = fakeAuth(false);
  const fixture = await showStaff(auth, fakeApi());

  type(fixture, '#email', 'staff@harbour.ie');
  type(fixture, '#password', 'correct-horse');
  await submit(fixture, 'form.login');

  expect(auth.login).toHaveBeenCalledWith('staff@harbour.ie', 'correct-horse');
  expect(text(fixture)).toContain('Latte'); // products load straight after login
});

it('shows an error when login fails', async () => {
  const auth = fakeAuth(false);
  auth.login.mockReturnValue(throwError(() => new Error()));
  const fixture = await showStaff(auth, fakeApi());

  type(fixture, '#email', 'staff@harbour.ie');
  type(fixture, '#password', 'wrong-horse');
  await submit(fixture, 'form.login');

  expect(text(fixture)).toContain('Incorrect email or password');
});

it('does not try to log in with an empty form', async () => {
  const auth = fakeAuth(false);
  const fixture = await showStaff(auth, fakeApi());

  await submit(fixture, 'form.login');

  expect(auth.login).not.toHaveBeenCalled();
});

it('shows the login form again after being logged out', async () => {
  const auth = fakeAuth(true);
  const fixture = await showStaff(auth, fakeApi());

  auth.loggedIn.set(false); // what the interceptor does after a 401
  await fixture.whenStable();

  expect(fixture.nativeElement.querySelector('form.login')).not.toBeNull();
});

// MANAGING PRODUCTS

it('lists the products when logged in', async () => {
  const fixture = await showStaff(fakeAuth(true), fakeApi());

  expect(text(fixture)).toContain('Latte');
  expect(text(fixture)).toContain('€3.50');
});

it('adds a product with the price in cents', async () => {
  const api = fakeApi();
  const fixture = await showStaff(fakeAuth(true), api);

  type(fixture, '#new-name', 'Flat White');
  type(fixture, '#new-price', '3.70');
  await submit(fixture, 'form.add-product');

  expect(api.createProduct).toHaveBeenCalledWith({
    name: 'Flat White',
    base_price_cents: 370,
    available: true,
  });
  expect(text(fixture)).toContain('Flat White');
});

it('rejects a negative price', async () => {
  const api = fakeApi();
  const fixture = await showStaff(fakeAuth(true), api);

  type(fixture, '#new-name', 'Mocha');
  type(fixture, '#new-price', '-1');
  await submit(fixture, 'form.add-product');

  expect(api.createProduct).not.toHaveBeenCalled();
  expect(text(fixture)).toContain('Enter a name and a price of €0.00 or more');
});

it('switches a product to unavailable', async () => {
  const api = fakeApi();
  const fixture = await showStaff(fakeAuth(true), api);

  fixture.nativeElement.querySelector('button.toggle').click();
  await fixture.whenStable();

  expect(api.updateProduct).toHaveBeenCalledWith(1, { available: false });
  expect(text(fixture)).toContain('Unavailable');
});

it('archives a product after confirming', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  const api = fakeApi();
  const fixture = await showStaff(fakeAuth(true), api);

  fixture.nativeElement.querySelector('button.archive').click();
  await fixture.whenStable();

  expect(api.archiveProduct).toHaveBeenCalledWith(1);
  expect(text(fixture)).not.toContain('Latte');
});

it('keeps the product when archiving is cancelled', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(false);
  const api = fakeApi();
  const fixture = await showStaff(fakeAuth(true), api);

  fixture.nativeElement.querySelector('button.archive').click();
  await fixture.whenStable();

  expect(api.archiveProduct).not.toHaveBeenCalled();
});

it('shows an error when a change cannot be saved', async () => {
  const api = fakeApi();
  api.updateProduct.mockReturnValue(throwError(() => new Error()));
  const fixture = await showStaff(fakeAuth(true), api);

  fixture.nativeElement.querySelector('button.toggle').click();
  await fixture.whenStable();

  expect(text(fixture)).toContain('Could not save the change');
});
