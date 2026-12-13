import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { Trip } from '../models/trip';
import { User } from '../models/user';
import { AuthResponse, RegisterResponse } from '../models/auth-response';

@Injectable({
  providedIn: 'root'
})
export class TripData {
  private readonly baseUrl = environment.apiUrl;
  private readonly tripsUrl = `${this.baseUrl}/trips`;

  constructor(private http: HttpClient) { }

  // POST /login - returns a JWT
  login(user: User, passwd: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/login`, { email: user.email, password: passwd });
  }

  // POST /register - an already signed-in administrator creates another account
  register(user: User, passwd: string): Observable<RegisterResponse> {
    return this.http.post<RegisterResponse>(`${this.baseUrl}/register`, {
      name: user.name,
      email: user.email,
      password: passwd
    });
  }

  getTrips(): Observable<Trip[]> {
    return this.http.get<Trip[]>(this.tripsUrl);
  }

  // The API now returns a single trip (404 if it does not exist) rather than a one-item array
  getTrip(tripCode: string): Observable<Trip> {
    return this.http.get<Trip>(`${this.tripsUrl}/${encodeURIComponent(tripCode)}`);
  }

  addTrip(trip: Trip): Observable<Trip> {
    return this.http.post<Trip>(this.tripsUrl, trip);
  }

  updateTrip(trip: Trip): Observable<Trip> {
    return this.http.put<Trip>(`${this.tripsUrl}/${encodeURIComponent(trip.code)}`, trip);
  }
}
