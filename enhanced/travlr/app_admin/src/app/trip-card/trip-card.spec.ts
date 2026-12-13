import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { TripCard } from './trip-card';
import { AuthenticationService } from '../services/authentication';
import { Trip } from '../models/trip';

const trip: Trip = {
  code: 'GALR210214', name: 'Gale Reef', length: '4 nights', start: '2021-02-14',
  resort: 'Emerald Bay', perPerson: '799.00', image: 'reef1.jpg', description: '<p>Nice</p><script>alert(1)</script>'
};

describe('TripCard', () => {
  let fixture: ComponentFixture<TripCard>;
  let loggedIn = false;

  beforeEach(async () => {
    loggedIn = false;
    await TestBed.configureTestingModule({
      imports: [TripCard],
      providers: [provideRouter([]), provideHttpClient(), { provide: AuthenticationService, useValue: { isLoggedIn: () => loggedIn } }]
    }).compileComponents();
    fixture = TestBed.createComponent(TripCard);
    fixture.componentRef.setInput('trip', trip);
    await fixture.whenStable();
  });

  it('shows the trip name and hides Edit when signed out', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Gale Reef');
    expect(el.querySelector('button')).toBeNull();
  });

  it('does not render script tags from the description', () => {
    expect((fixture.nativeElement as HTMLElement).querySelector('script')).toBeNull();
  });

  it('navigates to /edit-trip/:code', () => {
    const router = TestBed.inject(Router);
    const spy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.componentInstance.editTrip(trip);
    expect(spy).toHaveBeenCalledWith(['edit-trip', 'GALR210214']);
  });
});
