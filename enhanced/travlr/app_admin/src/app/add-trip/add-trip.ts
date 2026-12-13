import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TripData } from '../services/trip-data';
import { Trip } from '../models/trip';
import { getApiErrorMessage } from '../utils/api-error';

@Component({
  selector: 'app-add-trip',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './add-trip.html',
  styleUrl: './add-trip.css'
})
export class AddTrip implements OnInit {
  addForm!: FormGroup;
  submitted = false;
  saving = false;
  errorMessage = '';

  constructor(
    private formBuilder: FormBuilder,
    private router: Router,
    private tripService: TripData
  ) { }

  ngOnInit(): void {
    // Rules mirror the API's validation so most mistakes are caught before a request is sent
    this.addForm = this.formBuilder.group({
      code: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9_-]{3,30}$/)]],
      name: ['', [Validators.required, Validators.maxLength(100)]],
      length: ['', [Validators.required, Validators.maxLength(50)]],
      start: ['', Validators.required],
      resort: ['', [Validators.required, Validators.maxLength(100)]],
      perPerson: ['', [Validators.required, Validators.pattern(/^\d{1,7}(\.\d{1,2})?$/)]],
      image: ['', [Validators.required, Validators.pattern(/^[\w.-]+\.(jpg|jpeg|png|gif|webp)$/i)]],
      description: ['', [Validators.required, Validators.maxLength(5000)]],
    });
  }

  public onSubmit(): void {
    this.submitted = true;
    this.errorMessage = '';
    if (this.addForm.invalid || this.saving) {
      return;
    }
    this.saving = true;
    this.tripService.addTrip(this.addForm.value as Trip).subscribe({
      next: () => this.router.navigate(['']),
      error: (error: unknown) => {
        this.saving = false;
        this.errorMessage = getApiErrorMessage(error, 'The trip could not be saved.');
      }
    });
  }

  // Short name used by the template to reach form controls
  get f() { return this.addForm.controls; }
}
