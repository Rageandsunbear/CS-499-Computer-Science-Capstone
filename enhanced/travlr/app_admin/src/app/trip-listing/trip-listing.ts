import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { TripCard } from '../trip-card/trip-card';
import { Trip } from '../models/trip';
import { TripData } from '../services/trip-data';
import { AuthenticationService } from '../services/authentication';
import { getApiErrorMessage } from '../utils/api-error';

@Component({
  imports: [CommonModule, TripCard],
  selector: 'app-trip-listing',
  styleUrls: ['./trip-listing.css'],
  templateUrl: './trip-listing.html'
})
export class TripListing implements OnInit {
  trips: Trip[] = [];
  message = '';
  errorMessage = '';

  constructor(
    private tripDataService: TripData,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private authenticationService: AuthenticationService
  ) { }

  public isLoggedIn(): boolean {
    return this.authenticationService.isLoggedIn();
  }

  public addTrip(): void {
    this.router.navigate(['add-trip']);
  }

  ngOnInit(): void {
    this.loadTrips();
  }

  private loadTrips(): void {
    this.tripDataService.getTrips().subscribe({
      next: (trips) => {
        this.trips = trips;
        this.message = trips.length ? '' : 'There are no trips in the database yet.';
        this.cdr.markForCheck();
      },
      error: (error: unknown) => {
        this.errorMessage = getApiErrorMessage(error, 'Trips could not be loaded.');
        this.cdr.markForCheck();
      }
    });
  }
}
