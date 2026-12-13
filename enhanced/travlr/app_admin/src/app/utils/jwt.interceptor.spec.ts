import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';

import { jwtInterceptor } from './jwt.interceptor';
import { AuthenticationService } from '../services/authentication';
import { environment } from '../../environments/environment';

describe('jwtInterceptor', () => {
  let http: HttpClient;
  let ctrl: HttpTestingController;
  let auth: { isLoggedIn: ReturnType<typeof vi.fn>; getToken: ReturnType<typeof vi.fn>; logout: ReturnType<typeof vi.fn> };
  let router: { navigate: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    auth = { isLoggedIn: vi.fn().mockReturnValue(true), getToken: vi.fn().mockReturnValue('abc'), logout: vi.fn() };
    router = { navigate: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([jwtInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthenticationService, useValue: auth },
        { provide: Router, useValue: router }
      ]
    });
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
  });

  it('adds the bearer token to API calls', () => {
    http.get(`${environment.apiUrl}/trips`).subscribe();
    const req = ctrl.expectOne(`${environment.apiUrl}/trips`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer abc');
    req.flush([]);
  });

  it('does not send the token to the login endpoint', () => {
    http.post(`${environment.apiUrl}/login`, {}).subscribe();
    const req = ctrl.expectOne(`${environment.apiUrl}/login`);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('never sends the token to other hosts', () => {
    http.get('https://example.com/data').subscribe();
    const req = ctrl.expectOne('https://example.com/data');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('signs out and redirects to login on a 401', () => {
    http.get(`${environment.apiUrl}/trips`).subscribe({ error: () => undefined });
    ctrl.expectOne(`${environment.apiUrl}/trips`).flush({ message: 'x' }, { status: 401, statusText: 'Unauthorized' });
    expect(auth.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});
