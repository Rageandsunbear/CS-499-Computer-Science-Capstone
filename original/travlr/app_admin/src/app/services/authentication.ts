import { Inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { BROWSER_STORAGE } from '../storage';
import { User } from '../models/user';
import { AuthResponse } from '../models/auth-response';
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

  // True only if a token exists, can be decoded, and has not expired
  public isLoggedIn(): boolean {
    const payload = this.decodePayload();
    return !!payload && payload.exp > Date.now() / 1000;
  }

  // Call only after isLoggedIn() returns true
  public getCurrentUser(): User {
    const { email, name } = this.decodePayload();
    return { email, name } as User;
  }

  public login(user: User, passwd: string): Observable<AuthResponse> {
    return this.tripData.login(user, passwd).pipe(
      tap((resp) => this.saveToken(resp.token))
    );
  }

  public register(user: User, passwd: string): Observable<AuthResponse> {
    return this.tripData.register(user, passwd).pipe(
      tap((resp) => this.saveToken(resp.token))
    );
  }

  private decodePayload(): any {
    const token = this.getToken();
    if (!token) {
      return null;
    }
    try {
      return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    } catch {
      return null;
    }
  }
}
