import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { expect, it } from 'vitest';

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