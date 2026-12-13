import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { TripData } from '../services/trip-data';
import { Trip } from '../models/trip';
import { getApiErrorMessage } from '../utils/api-error';

@Component({
  selector: 'app-edit-trip',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  styleUrl: './edit-trip.css',
  templateUrl: './edit-trip.html',
})
export class EditTrip implements OnInit {
  public editForm!: FormGroup;
  submitted = false;
  saving = false;
  errorMessage = '';

  constructor(
    private formBuilder: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private tripDataService: TripData
  ) { }

  ngOnInit(): void {
    const tripCode = this.route.snapshot.paramMap.get('code');
    if (!tripCode) {
      this.router.navigate(['']);
      return;
    }

    this.editForm = this.formBuilder.group({
      // The code identifies the trip, so it is shown but cannot be edited
      code: [{ value: tripCode, disabled: true }, Validators.required],
      name: ['', [Validators.required, Validators.maxLength(100)]],
      length: ['', [Validators.required, Validators.maxLength(50)]],
      start: ['', Validators.required],
      resort: ['', [Validators.required, Validators.maxLength(100)]],
      perPerson: ['', [Validators.required, Validators.pattern(/^\d{1,7}(\.\d{1,2})?$/)]],
      image: ['', [Validators.required, Validators.pattern(/^[\w.-]+\.(jpg|jpeg|png|gif|webp)$/i)]],
      description: ['', [Validators.required, Validators.maxLength(5000)]]
    });

    this.tripDataService.getTrip(tripCode).subscribe({
      next: (trip) => {
        // A date input needs yyyy-MM-dd, but the database returns a full ISO timestamp
        this.editForm.patchValue({ ...trip, start: String(trip.start ?? '').substring(0, 10) });
      },
      error: (error: unknown) => {
        this.errorMessage = getApiErrorMessage(error, 'That trip could not be loaded.');
      }
    });
  }

  public onSubmit(): void {
    this.submitted = true;
    this.errorMessage = '';
    if (this.editForm.invalid || this.saving) {
      return;
    }
    this.saving = true;
    // getRawValue() includes the disabled code control, which the API requires
    this.tripDataService.updateTrip(this.editForm.getRawValue() as Trip).subscribe({
      next: () => this.router.navigate(['']),
      error: (error: unknown) => {
        this.saving = false;
        this.errorMessage = getApiErrorMessage(error, 'The trip could not be saved.');
      }
    });
  }

  // Short name used by the template to reach form controls
  get f() { return this.editForm.controls; }
}
