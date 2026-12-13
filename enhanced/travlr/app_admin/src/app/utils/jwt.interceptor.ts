import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { environment } from '../../environments/environment';
import { AuthenticationService } from '../services/authentication';

const isAuthEndpoint = (url: string) => url.endsWith('/login');

// Adds the JWT to requests for our own API only (never to third-party URLs), and signs the
// person out when the API says the token is no longer valid.
export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthenticationService);
  const router = inject(Router);

  const isApiCall = req.url.startsWith(environment.apiUrl);
  const sendToken = isApiCall && !isAuthEndpoint(req.url) && auth.isLoggedIn();

  const outgoing = sendToken
    ? req.clone({ setHeaders: { Authorization: `Bearer ${auth.getToken()}` } })
    : req;

  return next(outgoing).pipe(
    catchError((error: unknown) => {
      if (sendToken && error instanceof HttpErrorResponse && error.status === 401) {
        auth.logout();
        router.navigate(['/login']);
      }
      return throwError(() => error);
    })
  );
};
