import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';

import { authGuard } from './auth.guard';
import { AuthenticationService } from '../services/authentication';

describe('authGuard', () => {
  const run = (loggedIn: boolean) => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthenticationService, useValue: { isLoggedIn: () => loggedIn } }]
    });
    return TestBed.runInInjectionContext(() => authGuard({} as never, {} as never));
  };

  it('allows signed-in users', () => {
    expect(run(true)).toBe(true);
  });

  it('redirects signed-out users to /login', () => {
    const result = run(false) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/login');
  });
});
