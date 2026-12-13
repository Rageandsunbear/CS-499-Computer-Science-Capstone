import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TripListing } from './trip-listing';
import { environment } from '../../environments/environment';

describe('TripListing', () => {
  let fixture: ComponentFixture<TripListing>;
  let ctrl: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TripListing],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    fixture = TestBed.createComponent(TripListing);
    ctrl = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  it('shows trips returned by the API', () => {
    ctrl.expectOne(`${environment.apiUrl}/trips`).flush([
      { code: 'A1B', name: 'One', length: '', start: '', resort: '', perPerson: '1', image: 'a.jpg', description: 'd' }
    ]);
    fixture.detectChanges();
    expect(fixture.componentInstance.trips.length).toBe(1);
  });

  it('shows a friendly error when the API is down', () => {
    ctrl.expectOne(`${environment.apiUrl}/trips`).error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent).toContain('Cannot reach the server');
  });
});
