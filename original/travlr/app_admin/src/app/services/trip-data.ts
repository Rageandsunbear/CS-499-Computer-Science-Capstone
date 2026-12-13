import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { Trip } from '../models/trip';
import { User } from '../models/user';
import { AuthResponse } from '../models/auth-response';

@Injectable({
  providedIn: 'root'
})


export class TripData {

    constructor(private http: HttpClient) { }

    baseUrl = 'http://localhost:3000/api';
    url = `${this.baseUrl}/trips`;

    // Call to our /login endpoint, returns JWT
    login(user: User, passwd: string): Observable<AuthResponse> {
        return this.handleAuthAPICall('login', user, passwd);
    }

    // Call to our /register endpoint, creates user and returns JWT
    register(user: User, passwd: string): Observable<AuthResponse> {
        return this.handleAuthAPICall('register', user, passwd);
    }

    private handleAuthAPICall(endpoint: string, user: User, passwd: string): Observable<AuthResponse> {
        const formData = {
            name: user.name,
            email: user.email,
            password: passwd
        };
        return this.http.post<AuthResponse>(`${this.baseUrl}/${endpoint}`, formData);
    }

    getTrips(): Observable<Trip[]> {
        return this.http.get<Trip[]>(this.url);
    }

    addTrip(formData: Trip): Observable<Trip> {
        return this.http.post<Trip>(this.url, formData);
    }

    // The API returns an array, even for a single trip code
    getTrip(tripCode: string): Observable<Trip[]> {
        return this.http.get<Trip[]>(`${this.url}/${tripCode}`);
    }

    updateTrip(formData: Trip): Observable<Trip> {
        return this.http.put<Trip>(`${this.url}/${formData.code}`, formData);
    }
}
