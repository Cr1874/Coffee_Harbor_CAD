import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { beforeEach, expect, it } from 'vitest';

import { Auth } from './auth';

beforeEach(() => {
  sessionStorage.clear();
  TestBed.configureTestingModule({
    // provideHttpClientTesting catches requests, so no real server is needed.
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
});

it('stores the token after logging in', () => {
  const auth = TestBed.inject(Auth);
  const http = TestBed.inject(HttpTestingController);

  auth.login('staff@harbour.ie', 'correct-horse').subscribe();
  const request = http.expectOne('/api/auth/login');
  expect(request.request.method).toBe('POST');
  expect(request.request.body).toEqual({
    email: 'staff@harbour.ie',
    password: 'correct-horse',
  });
  // flush sends back a pretend reply from the server.
  request.flush({ access_token: 'abc', token_type: 'bearer' });

  expect(auth.loggedIn()).toBe(true);
  expect(sessionStorage.getItem('harbour_token')).toBe('abc');
});
