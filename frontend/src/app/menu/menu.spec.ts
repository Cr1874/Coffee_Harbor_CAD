import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { expect, it, vi } from 'vitest';

import { Menu } from './menu';
import { MenuApi } from './menu_api';
// This file contains tests for the Menu component. It uses a fake API instead of the real server to test different scenarios.
// The tests are written using the Vitest testing framework and Angular's TestBed utility.

// One pretend coffee for the tests.
const latte = { id: 1, name: 'Latte', base_price_cents: 350, available: true };

// Shows the Menu page using a pretend API instead of the real server.
async function showMenu(fakeApi: object) {
  TestBed.configureTestingModule({
    imports: [Menu],
    // useValue swaps the real MenuApi for the pretend one.
    providers: [{ provide: MenuApi, useValue: fakeApi }],
  });
  const fixture = TestBed.createComponent(Menu);
  // whenStable waits until Angular has finished updating the page.
  await fixture.whenStable();
  return fixture;
}

it('shows the coffees from the API', async () => {
  const fakeApi = { getProducts: () => of([latte]) };

  const fixture = await showMenu(fakeApi);

  expect(fixture.nativeElement.textContent).toContain('Latte');
  expect(fixture.nativeElement.textContent).toContain('€3.50');
});

it('shows an error and a Try again button when the API fails', async () => {
  const fakeApi = { getProducts: () => throwError(() => new Error()) };

  const fixture = await showMenu(fakeApi);

  expect(fixture.nativeElement.textContent).toContain('We could not load the menu');
  expect(fixture.nativeElement.textContent).toContain('Try again');
});

it('loads the menu again when Try again is clicked', async () => {
  // First call fails, second call works.
  let calls = 0;
  const fakeApi = {
    getProducts: () => {
      calls++;
      return calls === 1 ? throwError(() => new Error()) : of([latte]);
    },
  };
  const fixture = await showMenu(fakeApi);

  fixture.nativeElement.querySelector('button.retry').click();
  await fixture.whenStable();

  expect(calls).toBe(2);
  expect(fixture.nativeElement.textContent).toContain('Latte');
});

// BASKET: the page asks the API for each price, which uses the cafe_rules library.

it('adds the chosen drink to the basket with its price', async () => {
  // vi.fn is a pretend function that remembers how it was called.
  const priceOrder = vi.fn(() => of({ total_cents: 980 }));
  const fixture = await showMenu({ getProducts: () => of([latte]), priceOrder });
  const page = fixture.nativeElement;

  await click(fixture, 'button.customise');
  fill(page, 'size', 'large');
  fill(page, 'milk', 'oat');
  await click(fixture, '[formControlName="extraShot"]');
  fill(page, 'quantity', '2');
  await click(fixture, 'button.add-to-basket');

  expect(priceOrder).toHaveBeenCalledWith({
    product_id: 1, size: 'large', milk: 'oat', extras: ['extra_shot'], quantity: 2,
  });
  expect(page.textContent).toContain('2 × large Latte');
  // (350 + large 50 + oat 40 + extra shot 50) x 2
  expect(page.textContent).toContain('€9.80');
});

it('shows the reason when the API rejects a drink', async () => {
  const reason = 'The quantity must be a whole number from 1 to 6';
  const priceOrder = () =>
    throwError(() => new HttpErrorResponse({ status: 400, error: { detail: reason } }));
  const fixture = await showMenu({ getProducts: () => of([latte]), priceOrder });

  await click(fixture, 'button.customise');
  await click(fixture, 'button.add-to-basket');

  expect(fixture.nativeElement.textContent).toContain(reason);
});

it('places one order for every drink in the basket', async () => {
  const placeOrder = vi.fn(() => of({ id: 12, customer_name: 'Aoife', total_cents: 700 }));
  const fixture = await showBasketWithTwoLattes(placeOrder);

  fill(fixture.nativeElement, 'customerName', 'Aoife');
  await click(fixture, 'button.place-order');

  const item = { product_id: 1, size: 'small', milk: 'whole', extras: [], quantity: 1 };
  expect(placeOrder).toHaveBeenCalledWith({ customer_name: 'Aoife', items: [item, item] });
  expect(fixture.nativeElement.textContent).toContain('Order 12');
});

it('asks for a name before placing an order', async () => {
  const placeOrder = vi.fn();
  const fixture = await showBasketWithTwoLattes(placeOrder);

  await click(fixture, 'button.place-order');

  expect(placeOrder).not.toHaveBeenCalled();
  expect(fixture.nativeElement.textContent).toContain('Please enter your name');
});

async function showBasketWithTwoLattes(placeOrder: unknown) {
  const priceOrder = () => of({ total_cents: 350 });
  const fixture = await showMenu({ getProducts: () => of([latte]), priceOrder, placeOrder });
  await click(fixture, 'button.customise');
  await click(fixture, 'button.add-to-basket');
  await click(fixture, 'button.customise');
  await click(fixture, 'button.add-to-basket');
  return fixture;
}

async function click(fixture: ComponentFixture<Menu>, selector: string) {
  fixture.nativeElement.querySelector(selector).click();
  await fixture.whenStable();
}

// Set a dropdown or box to a value, like a user would.
function fill(page: HTMLElement, name: string, value: string) {
  const field = page.querySelector(`[formControlName="${name}"]`) as HTMLInputElement;
  field.value = value;
  // dispatchEvent tells Angular the value has changed.
  field.dispatchEvent(new Event('input'));
  field.dispatchEvent(new Event('change'));
}
