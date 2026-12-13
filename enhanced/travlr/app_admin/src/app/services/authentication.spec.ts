import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { AuthenticationService } from './authentication';
import { BROWSER_STORAGE } from '../storage';
import { environment } from '../../environments/environment';

// Builds an unsigned token with the given expiry; the UI only reads the payload.
const makeToken = (expOffsetSeconds: number) => {
  const payload = { _id: '1', email: 'a@b.co', name: 'Ada', iat: 0, exp: Math.floor(Date.now() / 1000) + expOffsetSeconds };
  return `h.${btoa(JSON.stringify(payload))}.s`;
};

describe('AuthenticationService', () => {
  let service: AuthenticationService;
  let http: HttpTestingController;
  let store: Record<string, string>;

  beforeEach(() => {
    store = {};
    const fakeStorage = {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => { store[k] = v; },
      removeItem: (k: string) => { delete store[k]; }
    } as unknown as Storage;

    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: BROWSER_STORAGE, useValue: fakeStorage }]
    });
    service = TestBed.inject(AuthenticationService);
    http = TestBed.inject(HttpTestingController);
  });

  it('is logged out with no token', () => {
    expect(service.isLoggedIn()).toBe(false);
    expect(service.getCurrentUser()).toBeNull();
  });

  it('is logged in with an unexpired token', () => {
    service.saveToken(makeToken(3600));
    expect(service.isLoggedIn()).toBe(true);
    expect(service.getCurrentUser()?.name).toBe('Ada');
  });

  it('treats an expired token as logged out', () => {
    service.saveToken(makeToken(-60));
    expect(service.isLoggedIn()).toBe(false);
  });

  it('treats a garbage token as logged out instead of throwing', () => {
    service.saveToken('not-a-jwt');
    expect(service.isLoggedIn()).toBe(false);
  });

  it('logout removes the token', () => {
    service.saveToken(makeToken(3600));
    service.logout();
    expect(service.getToken()).toBe('');
  });

  it('login stores the returned token', () => {
    const token = makeToken(3600);
    service.login({ email: 'a@b.co', name: '' }, 'pw').subscribe();
    http.expectOne(`${environment.apiUrl}/login`).flush({ token });
    expect(service.getToken()).toBe(token);
  });

  it('register does not replace the current session token', () => {
    const mine = makeToken(3600);
    service.saveToken(mine);
    service.register({ email: 'new@b.co', name: 'New' }, 'a-long-password').subscribe();
    http.expectOne(`${environment.apiUrl}/register`).flush({ message: 'Account created', user: { name: 'New', email: 'new@b.co' } });
    expect(service.getToken()).toBe(mine);
  });
});
