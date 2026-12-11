import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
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
    providers: [{ provide: MenuApi, useValue: fakeApi }],
  });
  const fixture = TestBed.createComponent(Menu);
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

// ORDER PRICE: the page asks the API, which uses the cafe_rules library.

it('sends the chosen options and shows the price from the API', async () => {
  const priceOrder = vi.fn(() => of({ total_cents: 980 }));
  const fixture = await customiseLatte({ priceOrder });
  const page = fixture.nativeElement;

  fill(page, 'size', 'large');
  fill(page, 'milk', 'oat');
  page.querySelector('[formControlName="extraShot"]').click();
  fill(page, 'quantity', '2');
  page.querySelector('button.get-price').click();
  await fixture.whenStable();

  expect(priceOrder).toHaveBeenCalledWith({
    product_id: 1, size: 'large', milk: 'oat', extras: ['extra_shot'], quantity: 2,
  });
  // (350 + large 50 + oat 40 + extra shot 50) x 2
  expect(page.textContent).toContain('€9.80');
});

it('shows the reason when the API rejects the order', async () => {
  const reason = 'The quantity must be a whole number from 1 to 6';
  const priceOrder = () =>
    throwError(() => new HttpErrorResponse({ status: 400, error: { detail: reason } }));
  const fixture = await customiseLatte({ priceOrder });
  const page = fixture.nativeElement;

  fill(page, 'quantity', '7');
  page.querySelector('button.get-price').click();
  await fixture.whenStable();

  expect(page.textContent).toContain(reason);
});

// PLACING AN ORDER

it('places an order and shows the order number', async () => {
  const placeOrder = vi.fn(() =>
    of({ id: 12, product_id: 1, customer_name: 'Aoife', total_cents: 350 }),
  );
  const fixture = await customiseLatte({ placeOrder });
  const page = fixture.nativeElement;

  fill(page, 'customerName', 'Aoife');
  page.querySelector('button.place-order').click();
  await fixture.whenStable();

  expect(placeOrder).toHaveBeenCalledWith({
    customer_name: 'Aoife', product_id: 1, size: 'small', milk: 'whole', extras: [], quantity: 1,
  });
  expect(page.textContent).toContain('Order 12');
});

it('asks for a name before placing an order', async () => {
  const placeOrder = vi.fn();
  const fixture = await customiseLatte({ placeOrder });

  fixture.nativeElement.querySelector('button.place-order').click();
  await fixture.whenStable();

  expect(placeOrder).not.toHaveBeenCalled();
  expect(fixture.nativeElement.textContent).toContain('Please enter your name');
});

// Shows the menu with pretend order calls, then opens the Latte's choices.
async function customiseLatte(orderCalls: object) {
  const fixture = await showMenu({ getProducts: () => of([latte]), ...orderCalls });
  fixture.nativeElement.querySelector('button.customise').click();
  await fixture.whenStable();
  return fixture;
}

// Set a dropdown or box to a value, like a user would.
function fill(page: HTMLElement, name: string, value: string) {
  const field = page.querySelector(`[formControlName="${name}"]`) as HTMLInputElement;
  field.value = value;
  field.dispatchEvent(new Event('input'));
  field.dispatchEvent(new Event('change'));
}
