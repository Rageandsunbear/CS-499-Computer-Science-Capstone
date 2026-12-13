import { Inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { BROWSER_STORAGE } from '../storage';
import { User } from '../models/user';
import { AuthResponse, RegisterResponse } from '../models/auth-response';
import { JwtPayload } from '../models/jwt-payload';
import { TripData } from './trip-data';

const TOKEN_KEY = 'travlr-token';

@Injectable({
  providedIn: 'root'
})
export class AuthenticationService {

  constructor(
    @Inject(BROWSER_STORAGE) private storage: Storage,
    private tripData: TripData
  ) { }

  public getToken(): string {
    return this.storage.getItem(TOKEN_KEY) || '';
  }

  public saveToken(token: string): void {
    this.storage.setItem(TOKEN_KEY, token);
  }

  public logout(): void {
    this.storage.removeItem(TOKEN_KEY);
  }

  // True only if a token exists, can be decoded, and has not expired.
  // (This is a convenience check for the UI; the server is what actually enforces access.)
  public isLoggedIn(): boolean {
    const payload = this.decodePayload();
    return !!payload && payload.exp > Date.now() / 1000;
  }

  public getCurrentUser(): User | null {
    const payload = this.decodePayload();
    return payload ? { email: payload.email, name: payload.name } as User : null;
  }

  public login(user: User, passwd: string): Observable<AuthResponse> {
    return this.tripData.login(user, passwd).pipe(
      tap((resp) => this.saveToken(resp.token))
    );
  }

  // Creating another staff account must not replace the current administrator's session,
  // so unlike login() this does not store a token.
  public register(user: User, passwd: string): Observable<RegisterResponse> {
    return this.tripData.register(user, passwd);
  }

  private decodePayload(): JwtPayload | null {
    const token = this.getToken();
    if (!token) {
      return null;
    }
    try {
      return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as JwtPayload;
    } catch {
      return null;
    }
  }
}
