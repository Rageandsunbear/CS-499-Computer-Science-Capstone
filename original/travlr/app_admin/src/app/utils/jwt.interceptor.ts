import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { AuthenticationService } from '../services/authentication';

// Adds the JWT to API requests, except login and register
export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthenticationService);
  const isAuthApi = req.url.endsWith('/login') || req.url.endsWith('/register');

  if (!isAuthApi && auth.isLoggedIn()) {
    return next(req.clone({
      setHeaders: { Authorization: `Bearer ${auth.getToken()}` }
    }));
  }
  return next(req);
};
