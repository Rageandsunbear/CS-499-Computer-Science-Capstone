import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { EditTrip } from './edit-trip';
import { environment } from '../../environments/environment';

const stored = {
  _id: 'abc', code: 'GALR210214', name: 'Gale Reef', length: '4 nights', start: '2021-02-14T08:00:00.000Z',
  resort: 'Emerald Bay', perPerson: '799.00', image: 'reef1.jpg', description: '<p>Nice</p>'
};

describe('EditTrip', () => {
  let fixture: ComponentFixture<EditTrip>;
  let component: EditTrip;
  let ctrl: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EditTrip],
      providers: [
        provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map([['code', 'GALR210214']]) } } }
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(EditTrip);
    component = fixture.componentInstance;
    ctrl = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  it('loads the trip named in the URL and trims the date for the date input', () => {
    ctrl.expectOne(`${environment.apiUrl}/trips/GALR210214`).flush(stored);
    expect(component.editForm.getRawValue().name).toBe('Gale Reef');
    expect(component.editForm.getRawValue().start).toBe('2021-02-14');
  });

  it('keeps the trip code read-only', () => {
    ctrl.expectOne(`${environment.apiUrl}/trips/GALR210214`).flush(stored);
    expect(component.editForm.get('code')?.disabled).toBe(true);
  });

  it('sends the code in the update body and navigates home', () => {
    const nav = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    ctrl.expectOne(`${environment.apiUrl}/trips/GALR210214`).flush(stored);
    component.onSubmit();
    const req = ctrl.expectOne(`${environment.apiUrl}/trips/GALR210214`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body.code).toBe('GALR210214');
    req.flush(stored);
    expect(nav).toHaveBeenCalledWith(['']);
  });

  it('shows a message when the trip does not exist', () => {
    ctrl.expectOne(`${environment.apiUrl}/trips/GALR210214`).flush({ message: 'Trip GALR210214 not found' }, { status: 404, statusText: 'Not Found' });
    expect(component.errorMessage).toContain('not found');
  });
});
