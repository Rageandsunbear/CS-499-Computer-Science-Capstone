import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AddTrip } from './add-trip';
import { environment } from '../../environments/environment';

const valid = {
  code: 'NEWT210101', name: 'New Trip', length: '3 nights', start: '2026-01-01',
  resort: 'Blue Lagoon', perPerson: '999.00', image: 'reef1.jpg', description: '<p>Hi</p>'
};

describe('AddTrip', () => {
  let fixture: ComponentFixture<AddTrip>;
  let component: AddTrip;
  let ctrl: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddTrip],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    fixture = TestBed.createComponent(AddTrip);
    component = fixture.componentInstance;
    ctrl = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  it('does not call the API when the form is invalid', () => {
    component.addForm.patchValue({ ...valid, perPerson: 'free' });
    component.onSubmit();
    ctrl.expectNone(`${environment.apiUrl}/trips`);
    expect(component.addForm.invalid).toBe(true);
  });

  it('posts a valid trip and navigates home', () => {
    const nav = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    component.addForm.patchValue(valid);
    component.onSubmit();
    const req = ctrl.expectOne(`${environment.apiUrl}/trips`);
    expect(req.request.method).toBe('POST');
    req.flush(valid, { status: 201, statusText: 'Created' });
    expect(nav).toHaveBeenCalledWith(['']);
  });

  it('shows the server message when the code already exists', () => {
    component.addForm.patchValue(valid);
    component.onSubmit();
    ctrl.expectOne(`${environment.apiUrl}/trips`).flush({ message: 'A trip with code NEWT210101 already exists' }, { status: 409, statusText: 'Conflict' });
    expect(component.errorMessage).toContain('already exists');
    expect(component.saving).toBe(false);
  });
});
