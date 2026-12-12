import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

const TOKEN_KEY = 'harbour_token';

interface TokenResponse {
  access_token: string;
  token_type: string;
}

@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly http = inject(HttpClient);

  // sessionStorage keeps the login through a page refresh,
  // but forgets it when the browser tab is closed.
  readonly token = signal<string | null>(sessionStorage.getItem(TOKEN_KEY));
  readonly loggedIn = computed(() => this.token() !== null);

  login(email: string, password: string): Observable<TokenResponse> {
    return this.http.post<TokenResponse>('/api/auth/login', { email, password }).pipe(
      // tap saves the token without changing what login() sends back.
      tap((response) => {
        sessionStorage.setItem(TOKEN_KEY, response.access_token);
        this.token.set(response.access_token);
      }),
    );
  }

  logout(): void {
    sessionStorage.removeItem(TOKEN_KEY);
    this.token.set(null);
  }
}
