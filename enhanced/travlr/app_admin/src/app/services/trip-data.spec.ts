import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { TripData } from './trip-data';
import { environment } from '../../environments/environment';
import { Trip } from '../models/trip';

const trip: Trip = {
  code: 'GALR210214', name: 'Gale Reef', length: '4 nights', start: '2021-02-14',
  resort: 'Emerald Bay', perPerson: '799.00', image: 'reef1.jpg', description: '<p>x</p>'
};

describe('TripData', () => {
  let service: TripData;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(TripData);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('gets the trip list from the configured API', () => {
    service.getTrips().subscribe((r) => expect(r.length).toBe(1));
    http.expectOne(`${environment.apiUrl}/trips`).flush([trip]);
  });

  it('gets one trip by code', () => {
    service.getTrip('GALR210214').subscribe((r) => expect(r.code).toBe('GALR210214'));
    http.expectOne(`${environment.apiUrl}/trips/GALR210214`).flush(trip);
  });

  it('encodes unusual characters in the trip code', () => {
    service.getTrip('a b').subscribe();
    http.expectOne(`${environment.apiUrl}/trips/a%20b`).flush(trip);
  });

  it('posts a new trip', () => {
    service.addTrip(trip).subscribe();
    const req = http.expectOne(`${environment.apiUrl}/trips`);
    expect(req.request.method).toBe('POST');
    req.flush(trip);
  });

  it('puts an updated trip to its code URL', () => {
    service.updateTrip(trip).subscribe();
    const req = http.expectOne(`${environment.apiUrl}/trips/GALR210214`);
    expect(req.request.method).toBe('PUT');
    req.flush(trip);
  });

  it('logs in with email and password only', () => {
    service.login({ email: 'a@b.co', name: '' }, 'secret-password').subscribe();
    const req = http.expectOne(`${environment.apiUrl}/login`);
    expect(req.request.body).toEqual({ email: 'a@b.co', password: 'secret-password' });
    req.flush({ token: 't' });
  });
});
