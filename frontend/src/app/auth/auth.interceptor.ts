import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

import { Auth } from './auth';

// Runs on every API request: attaches the staff token, and logs out
// if the API rejects it (for example after it expires).
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(Auth);
  const token = auth.token();
  // A request can't be changed, so send a copy with the token added.
  const sent = token
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;

  return next(sent).pipe(
    catchError((error: HttpErrorResponse) => {
      // A 401 from the login form itself just means a wrong password.
      if (error.status === 401 && !request.url.endsWith('/api/auth/login')) {
        auth.logout();
      }
      // Pass the error on, so the page can still show a message.
      return throwError(() => error);
    }),
  );
};
